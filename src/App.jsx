import React, { useCallback, useEffect, useState } from 'react';
import { NOOR_TOUR, findEdgePath } from './data/tourGraph';
import NoorHybridEngine from './engine/NoorHybridEngine';
import NoorHUD from './components/NoorHUD';

export default function App() {
  const [currentNodeId, setCurrentNodeId] = useState(NOOR_TOUR.startNodeId);
  const [transitionQueue, setTransitionQueue] = useState([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [bootReady, setBootReady] = useState(false);

  useEffect(() => {
    if (loadProgress >= 1) {
      const t = setTimeout(() => setBootReady(true), 220);
      return () => clearTimeout(t);
    }
  }, [loadProgress]);

  const handleNavigateTo = useCallback(
    (targetNodeId) => {
      if (!targetNodeId || targetNodeId === currentNodeId) return;
      if (transitionQueue.length > 0) return;

      const path = findEdgePath(NOOR_TOUR, currentNodeId, targetNodeId);
      if (path.length === 0) {
        setCurrentNodeId(targetNodeId);
        return;
      }

      setTransitionQueue(
        path.map((step, idx) => ({
          ...step,
          stepKey: `${step.from}->${step.to}-${Date.now()}-${idx}`
        }))
      );
    },
    [currentNodeId, transitionQueue.length]
  );

  const handleTransitionStepComplete = useCallback((arrivedNodeId) => {
    setCurrentNodeId(arrivedNodeId);
    setTransitionQueue((prev) => {
      const next = prev.slice(1);
      if (next.length === 0) setIsTransitioning(false);
      return next;
    });
  }, []);

  const handleTransitionStateChange = useCallback((running) => {
    setIsTransitioning(running);
  }, []);

  return (
    <main className="app-shell">
      <div className={`boot-loader ${bootReady ? 'is-ready' : ''}`}>
        <div className="boot-logo">{NOOR_TOUR.brand.name}</div>
        <div className="boot-bar">
          <div className="boot-bar-fill" style={{ width: `${Math.round(loadProgress * 100)}%` }} />
        </div>
      </div>

      <NoorHybridEngine
        tour={NOOR_TOUR}
        currentNodeId={currentNodeId}
        transitionQueue={transitionQueue}
        onTransitionStepComplete={handleTransitionStepComplete}
        onTransitionStateChange={handleTransitionStateChange}
        onNavigateTo={handleNavigateTo}
        onLoadProgress={setLoadProgress}
      />

      <NoorHUD
        tour={NOOR_TOUR}
        currentNodeId={currentNodeId}
        isTransitioning={isTransitioning}
        onNavigateTo={handleNavigateTo}
      />
    </main>
  );
}
