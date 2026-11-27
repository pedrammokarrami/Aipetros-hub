import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuiltStartupsModal } from './components/BuiltStartupsModal';
import { InspectionCard } from './components/InspectionCard';
import { OwnerControlPanel } from './components/OwnerControlPanel';
import { StartupsHub } from './components/StartupsHub';
import { TimelineBar } from './components/TimelineBar';
import { TopStatusBar } from './components/TopStatusBar';
import {
  IsometricOfficeViewport,
  type CameraFocusGoal,
} from './scene/IsometricOfficeViewport';
import {
  createSimulationStateForStartup,
  getDepartmentById,
  getEmployeeSpecById,
  setSimulationSpeed,
  stepSimulation,
  toggleSimulationPaused,
} from './sim/engine';
import { OVERVIEW_CAMERA_STATE } from './sim/presets';
import type {
  BuiltStartupRecord,
  DepartmentId,
  InspectionSelection,
  SimSpeed,
  SimulationState,
} from './sim/types';
import {
  archiveCompletedStartup,
  createCustomStartupRecord,
  deleteStartupRecord,
  loadBuiltStartups,
  normalizeStartupRecord,
  resetDefaultStartups,
  saveBuiltStartups,
  syncStartupFromSim,
  updateStartupRecord,
  type NewStartupInput,
} from './sim/ventures';

function getRoomFocusZoom(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 640) {
    return 1.32;
  }
  return 1.48;
}

export function App() {
  const [startups, setStartups] = useState<BuiltStartupRecord[]>(() => loadBuiltStartups());
  // Default entry view: Startups Hub (selectedStartupId === null)
  const [selectedStartupId, setSelectedStartupId] = useState<string | null>(null);
  const [activeDept, setActiveDept] = useState<DepartmentId>('executive');
  const [selection, setSelection] = useState<InspectionSelection | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [autoFollow, setAutoFollow] = useState<boolean>(true);
  const [showcaseStartupId, setShowcaseStartupId] = useState<string | null>(null);
  const [justCompleted, setJustCompleted] = useState<boolean>(false);
  const [ownerPanelOpen, setOwnerPanelOpen] = useState<boolean>(false);
  const [ownerPanelInitialId, setOwnerPanelInitialId] = useState<string | null>(null);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [lockEnabled, setLockEnabled] = useState<boolean>(false);

  const selectedStartup = useMemo(
    () => startups.find((s) => s.id === selectedStartupId) ?? null,
    [startups, selectedStartupId]
  );

  // Sync optional PIN lock badge state on mount
  useEffect(() => {
    let mounted = true;
    fetch('/api/owner-lock/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabled?: boolean } | null) => {
        if (mounted && data && typeof data.enabled === 'boolean') {
          setLockEnabled(data.enabled);
        }
      })
      .catch(() => {
        // Ignore if lock endpoint unavailable during static preview
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Live 3D simulation state ref initialized lazily whenever a startup's Build Room is entered
  const simStateRef = useRef<SimulationState>(createSimulationStateForStartup(startups[0]));
  const [uiSim, setUiSim] = useState<SimulationState>(() => simStateRef.current);
  const completedNoticeIdsRef = useRef<Set<string>>(new Set());

  const [cameraGoal, setCameraGoal] = useState<CameraFocusGoal>({
    target: OVERVIEW_CAMERA_STATE.target,
    zoom: OVERVIEW_CAMERA_STATE.zoom,
    nonce: 0,
  });

  const lastTrackedDeptRef = useRef<DepartmentId>('executive');

  // Auto-Follow Active Room: smoothly tracks the active stage department while in Build Room
  useEffect(() => {
    if (!selectedStartupId || !autoFollow || showcaseStartupId) return;
    if (lastTrackedDeptRef.current !== uiSim.activeDepartmentId) {
      lastTrackedDeptRef.current = uiSim.activeDepartmentId;
      setActiveDept(uiSim.activeDepartmentId);
      const dept = getDepartmentById(uiSim.activeDepartmentId);
      setCameraGoal((prev) => ({
        target: dept.focusTarget,
        zoom: getRoomFocusZoom(),
        nonce: prev.nonce + 1,
      }));
    }
  }, [selectedStartupId, uiSim.activeDepartmentId, autoFollow, showcaseStartupId]);

  // Autonomous simulation loop (runs ONLY while inside a startup's Build Room and Owner Panel is closed)
  useEffect(() => {
    if (!selectedStartupId || ownerPanelOpen) return;

    let rafId = 0;
    let lastNow = performance.now();
    let lastUiSync = 0;
    let lastHubSync = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;

      const current = simStateRef.current;
      if (current.initialized && !current.paused) {
        const next = stepSimulation(current, dt);
        simStateRef.current = next;

        if (
          next.metrics.overallProgress >= 100 &&
          !completedNoticeIdsRef.current.has(selectedStartupId)
        ) {
          completedNoticeIdsRef.current.add(selectedStartupId);
          setJustCompleted(true);
          setUiSim(next);
          setStartups((prev) => {
            const updated = syncStartupFromSim(prev, selectedStartupId, next);
            saveBuiltStartups(updated);
            return updated;
          });
          lastUiSync = now;
          lastHubSync = now;
        } else {
          if (now - lastUiSync >= 140) {
            lastUiSync = now;
            setUiSim(next);
          }
          if (now - lastHubSync >= 900) {
            lastHubSync = now;
            setStartups((prev) => {
              const updated = syncStartupFromSim(prev, selectedStartupId, next);
              saveBuiltStartups(updated);
              return updated;
            });
          }
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedStartupId, ownerPanelOpen]);

  // Keyboard shortcuts while inside Build Room
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (showcaseStartupId) {
          setShowcaseStartupId(null);
        } else if (ownerPanelOpen) {
          setOwnerPanelOpen(false);
        } else if (selection) {
          setSelection(null);
        }
      } else if (e.key === ' ' && selectedStartupId && !showcaseStartupId && !ownerPanelOpen) {
        e.preventDefault();
        const next = toggleSimulationPaused(simStateRef.current);
        simStateRef.current = next;
        setUiSim(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStartupId, showcaseStartupId, ownerPanelOpen, selection]);

  const enterBuildRoomForStartup = useCallback((startup: BuiltStartupRecord) => {
    const freshSim = createSimulationStateForStartup(startup);
    simStateRef.current = freshSim;
    setUiSim(freshSim);
    setSelectedStartupId(startup.id);
    setActiveDept(freshSim.activeDepartmentId);
    lastTrackedDeptRef.current = freshSim.activeDepartmentId;
    setSelection(null);
    setHoverLabel(null);
    setShowcaseStartupId(null);
    setJustCompleted(false);
    setAutoFollow(true);

    if (freshSim.metrics.overallProgress >= 100) {
      completedNoticeIdsRef.current.add(startup.id);
    }

    const dept = getDepartmentById(freshSim.activeDepartmentId);
    setCameraGoal((prev) => ({
      target: dept.focusTarget,
      zoom: getRoomFocusZoom(),
      nonce: prev.nonce + 1,
    }));
  }, []);

  const handleEnterBuildRoomById = useCallback(
    (startupId: string) => {
      const target = startups.find((s) => s.id === startupId);
      if (target) {
        enterBuildRoomForStartup(target);
      }
    },
    [startups, enterBuildRoomForStartup]
  );

  const handleBackToHub = useCallback(() => {
    if (selectedStartupId) {
      const currentSim = simStateRef.current;
      setStartups((prev) => {
        const updated = syncStartupFromSim(prev, selectedStartupId, currentSim);
        saveBuiltStartups(updated);
        return updated;
      });
    }
    setSelectedStartupId(null);
    setSelection(null);
    setHoverLabel(null);
    setJustCompleted(false);
  }, [selectedStartupId]);

  const handleCreateStartup = useCallback(
    (input: NewStartupInput, enterImmediately: boolean) => {
      const record = createCustomStartupRecord(input);
      setStartups((prev) => {
        const updated = archiveCompletedStartup(prev, record);
        saveBuiltStartups(updated);
        return updated;
      });
      if (enterImmediately) {
        enterBuildRoomForStartup(record);
      }
    },
    [enterBuildRoomForStartup]
  );

  const handleCreateFromOwnerPanel = useCallback((input: NewStartupInput): BuiltStartupRecord => {
    const record = createCustomStartupRecord(input);
    setStartups((prev) => {
      const updated = archiveCompletedStartup(prev, record);
      saveBuiltStartups(updated);
      return updated;
    });
    return record;
  }, []);

  const syncOpenBuildWorkspaceIfNeeded = useCallback(
    (nextList: BuiltStartupRecord[]) => {
      if (!selectedStartupId) return;
      const updatedCurrent = nextList.find((s) => s.id === selectedStartupId);
      if (!updatedCurrent) {
        setSelectedStartupId(null);
        return;
      }
      const syncedSim = createSimulationStateForStartup(updatedCurrent);
      simStateRef.current = syncedSim;
      setUiSim(syncedSim);
      setActiveDept(syncedSim.activeDepartmentId);
      lastTrackedDeptRef.current = syncedSim.activeDepartmentId;
    },
    [selectedStartupId]
  );

  const handleUpdateStartup = useCallback(
    (startupId: string, updater: (current: BuiltStartupRecord) => BuiltStartupRecord) => {
      setStartups((prev) => {
        const updated = updateStartupRecord(prev, startupId, updater);
        saveBuiltStartups(updated);
        syncOpenBuildWorkspaceIfNeeded(updated);
        return updated;
      });
    },
    [syncOpenBuildWorkspaceIfNeeded]
  );

  const handleApplyEvaluatedStartup = useCallback(
    (evaluatedRecord: BuiltStartupRecord) => {
      const normalized = normalizeStartupRecord(evaluatedRecord);
      setStartups((prev) => {
        const updated = prev.map((item) => (item.id === normalized.id ? normalized : item));
        saveBuiltStartups(updated);
        syncOpenBuildWorkspaceIfNeeded(updated);
        return updated;
      });
    },
    [syncOpenBuildWorkspaceIfNeeded]
  );

  const handleDeleteStartup = useCallback(
    (startupId: string) => {
      setStartups((prev) => {
        if (prev.length <= 1) return prev;
        const updated = deleteStartupRecord(prev, startupId);
        saveBuiltStartups(updated);
        syncOpenBuildWorkspaceIfNeeded(updated);
        return updated;
      });
    },
    [syncOpenBuildWorkspaceIfNeeded]
  );

  const handleReplaceStartups = useCallback(
    (next: BuiltStartupRecord[]) => {
      const sanitized = next.map((item) => normalizeStartupRecord(item));
      saveBuiltStartups(sanitized);
      setStartups(sanitized);
      syncOpenBuildWorkspaceIfNeeded(sanitized);
    },
    [syncOpenBuildWorkspaceIfNeeded]
  );

  const handleResetDefaults = useCallback(() => {
    const defaults = resetDefaultStartups();
    saveBuiltStartups(defaults);
    setStartups(defaults);
    syncOpenBuildWorkspaceIfNeeded(defaults);
  }, [syncOpenBuildWorkspaceIfNeeded]);

  const handleOpenOwnerPanel = useCallback((startupId?: string) => {
    setOwnerPanelInitialId(startupId ?? null);
    setOwnerPanelOpen(true);
  }, []);

  const handleUserCameraInteract = useCallback(() => {
    setAutoFollow(false);
  }, []);

  const handleToggleAutoFollow = useCallback(() => {
    setAutoFollow((prev) => {
      const nextFollow = !prev;
      if (nextFollow && selectedStartupId) {
        const activeId = simStateRef.current.activeDepartmentId;
        lastTrackedDeptRef.current = activeId;
        setActiveDept(activeId);
        const dept = getDepartmentById(activeId);
        setSelection(null);
        setCameraGoal((g) => ({
          target: dept.focusTarget,
          zoom: getRoomFocusZoom(),
          nonce: g.nonce + 1,
        }));
      }
      return nextFollow;
    });
  }, [selectedStartupId]);

  const handleSelect = useCallback((sel: InspectionSelection | null) => {
    setSelection(sel);
    if (!sel) return;

    setAutoFollow(false);

    if (sel.kind === 'department') {
      setActiveDept(sel.id);
      const dept = getDepartmentById(sel.id);
      setCameraGoal((prev) => ({
        target: dept.focusTarget,
        zoom: window.innerWidth < 640 ? Math.min(1.48, dept.focusZoom) : dept.focusZoom,
        nonce: prev.nonce + 1,
      }));
    } else {
      const empSpec = getEmployeeSpecById(sel.id);
      if (empSpec) {
        setActiveDept(empSpec.departmentId);
      }
      const runtime = simStateRef.current.employees[sel.id];
      if (runtime) {
        setCameraGoal((prev) => ({
          target: [runtime.worldPos[0], 0.9, runtime.worldPos[2]],
          zoom: window.innerWidth < 640 ? 1.75 : 2.1,
          nonce: prev.nonce + 1,
        }));
      }
    }
  }, []);

  const handleFocusOverview = useCallback(() => {
    setSelection(null);
    setAutoFollow(false);
    setCameraGoal((prev) => ({
      target: OVERVIEW_CAMERA_STATE.target,
      zoom: window.innerWidth < 640 ? 0.96 : OVERVIEW_CAMERA_STATE.zoom,
      nonce: prev.nonce + 1,
    }));
  }, []);

  const handleFocusDepartment = useCallback(
    (id: DepartmentId) => {
      handleSelect({ kind: 'department', id });
    },
    [handleSelect]
  );

  const handleTogglePause = useCallback(() => {
    const next = toggleSimulationPaused(simStateRef.current);
    simStateRef.current = next;
    setUiSim(next);
  }, []);

  const handleSetSpeed = useCallback((speed: SimSpeed) => {
    const next = setSimulationSpeed(simStateRef.current, speed);
    simStateRef.current = next;
    setUiSim(next);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#080a0f] select-none">
      {/* STEP 1: Startups Hub (Default Entry View — choose or create a startup first) */}
      {!selectedStartup ? (
        <StartupsHub
          startups={startups}
          lockEnabled={lockEnabled}
          onEnterBuildRoom={handleEnterBuildRoomById}
          onOpenShowcase={(id) => setShowcaseStartupId(id)}
          onOpenOwnerPanel={handleOpenOwnerPanel}
          onCreateStartup={handleCreateStartup}
        />
      ) : (
        /* STEP 2: Startup Build & Rooms Workspace (dynamically loaded for selectedStartup) */
        <>
          <IsometricOfficeViewport
            key={selectedStartup.id}
            simStateRef={simStateRef}
            activeDept={activeDept}
            selection={selection}
            cameraGoal={cameraGoal}
            showOverlays={!showcaseStartupId && !ownerPanelOpen}
            onSelect={handleSelect}
            onHoverLabelChange={setHoverLabel}
            onUserCameraInteract={handleUserCameraInteract}
          />

          <TopStatusBar
            startup={selectedStartup}
            sim={uiSim}
            activeDept={activeDept}
            hoverLabel={hoverLabel}
            justCompleted={justCompleted}
            autoFollow={autoFollow}
            onBackToHub={handleBackToHub}
            onToggleAutoFollow={handleToggleAutoFollow}
            onSelectStageDepartment={handleFocusDepartment}
            onOpenLiveShowcase={() => setShowcaseStartupId(selectedStartup.id)}
            onOpenOwnerPanel={() => handleOpenOwnerPanel(selectedStartup.id)}
          />

          {selection && !showcaseStartupId && !ownerPanelOpen && (
            <InspectionCard
              startup={selectedStartup}
              sim={uiSim}
              selection={selection}
              onSelect={handleSelect}
            />
          )}

          <TimelineBar
            paused={uiSim.paused}
            speed={uiSim.speed}
            selection={selection}
            activeDepartmentId={activeDept}
            hideOnMobile={selection !== null || showcaseStartupId !== null || ownerPanelOpen}
            onTogglePause={handleTogglePause}
            onSetSpeed={handleSetSpeed}
            onFocusOverview={handleFocusOverview}
            onFocusDepartment={handleFocusDepartment}
          />
        </>
      )}

      {/* Owner Control Panel (Full Management, AI Evaluator, Inspector, JSON Import/Export & Lock) */}
      {ownerPanelOpen && (
        <OwnerControlPanel
          startups={startups}
          initialStartupId={ownerPanelInitialId ?? selectedStartup?.id ?? startups[0]?.id ?? null}
          ownerToken={ownerToken}
          onOwnerTokenChange={setOwnerToken}
          onLockStatusChange={setLockEnabled}
          onClose={() => setOwnerPanelOpen(false)}
          onCreateStartup={handleCreateFromOwnerPanel}
          onUpdateStartup={handleUpdateStartup}
          onApplyEvaluatedStartup={handleApplyEvaluatedStartup}
          onDeleteStartup={handleDeleteStartup}
          onReplaceStartups={handleReplaceStartups}
          onResetDefaults={handleResetDefaults}
          onEnterBuildRoom={(id) => {
            setOwnerPanelOpen(false);
            handleEnterBuildRoomById(id);
          }}
          onOpenShowcase={(id) => {
            setOwnerPanelOpen(false);
            setShowcaseStartupId(id);
          }}
        />
      )}

      {/* Live Site / Editorial Showcase Modal (for studio ventures or direct overview) */}
      {showcaseStartupId && (
        <BuiltStartupsModal
          startups={startups}
          initialSelectedId={showcaseStartupId}
          onClose={() => setShowcaseStartupId(null)}
          onLaunchNewStartup={() => {
            setShowcaseStartupId(null);
            handleBackToHub();
          }}
        />
      )}
    </main>
  );
}

export default App;
