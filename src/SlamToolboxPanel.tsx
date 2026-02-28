import { PanelExtensionContext, Topic } from "@foxglove/extension";
import React, { ReactElement, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

const SRV = {
  pauseToggle: "/slam_toolbox/pause_new_measurements",
  clearChanges: "/slam_toolbox/clear_changes",
  saveMap: "/slam_toolbox/save_map",
  serialize: "/slam_toolbox/serialize_map",
  deserialize: "/slam_toolbox/deserialize_map",
  manualLoopClosure: "/slam_toolbox/manual_loop_closure",
};

const MATCH = {
  UNSET: 0,
  START_AT_FIRST_NODE: 1,
  START_AT_GIVEN_POSE: 2,
  LOCALIZE_AT_POSE: 3,
};

function Panel({ context }: { context: PanelExtensionContext }): ReactElement {
  const [topics, setTopics] = useState<readonly Topic[] | undefined>();
  const [renderDone, setRenderDone] = useState<(() => void) | undefined>();

  const [status, setStatus] = useState<string>("Idle");
  const [paused, setPaused] = useState(false);

  const [mapName, setMapName] = useState("my_map");
  const [serializeFile, setSerializeFile] = useState("slam_state");
  const [deserializeFile, setDeserializeFile] = useState("slam_state");
  const [matchType, setMatchType] = useState<number>(MATCH.START_AT_FIRST_NODE);
  const [initX, setInitX] = useState(0);
  const [initY, setInitY] = useState(0);
  const [initTheta, setInitTheta] = useState(0);

  useLayoutEffect(() => {
    context.onRender = (renderState, done) => {
      setRenderDone(() => done);
      setTopics(renderState.topics);
    };
    context.watch("topics");
    return () => {
      context.onRender = undefined;
    };
  }, [context]);

  useEffect(() => {
    renderDone?.();
  }, [renderDone]);

  const slamTopics = useMemo(() => {
    const want = new Set([
      "/map",
      "/scan",
      "/tf",
      "/tf_static",
      "/odom",
      "/slam_toolbox/graph_visualization",
      "/slam_toolbox/scan_visualization",
    ]);
    return (topics ?? []).filter((t) => want.has(t.name));
  }, [topics]);

  const isHealthy = useMemo(() => {
    const names = new Set((topics ?? []).map((t) => t.name));
    return names.has("/scan") && names.has("/tf") && names.has("/tf_static") && names.has("/map");
  }, [topics]);

  const getCallService = () => {
    const callService = context.callService;
    if (!callService) {
      setStatus("Services not supported by this Foxglove connection (callService unavailable).");
      return undefined;
    }
    return callService;
  };

  const callEmpty = async (serviceName: string, label: string): Promise<void> => {
    const callService = getCallService();
    if (!callService) return;

    try {
      setStatus(`${label}…`);
      await callService(serviceName, {});
      setStatus(`${label}: OK`);
    } catch (err: any) {
      setStatus(`${label}: ERROR — ${err?.message ?? String(err)}`);
    }
  };

  const pauseToggle = async () => {
    const callService = getCallService();
    if (!callService) return;

    try {
      setStatus("Toggling pause…");
      const resp = (await callService(SRV.pauseToggle, {})) as any;
      const newPaused = Boolean(resp?.status);
      setPaused(newPaused);
      setStatus(newPaused ? "Paused new measurements" : "Resumed new measurements");
    } catch (err: any) {
      setStatus(`Pause: ERROR — ${err?.message ?? String(err)}`);
    }
  };

  const clearChanges = async () => {
    await callEmpty(SRV.clearChanges, "Clear changes");
  };

  const manualLoopClosure = async () => {
    await callEmpty(SRV.manualLoopClosure, "Manual loop closure");
  };

  const saveMap = async () => {
    const callService = getCallService();
    if (!callService) return;

    try {
      setStatus(`Saving map "${mapName}"…`);
      const resp = (await callService(SRV.saveMap, { name: { data: mapName } })) as any;

      const result = resp?.result;
      if (result === 0) setStatus(`Save map: OK (${mapName})`);
      else if (result === 1) setStatus("Save map: NO_MAP_RECEIVED");
      else if (result === 255) setStatus("Save map: UNDEFINED_FAILURE");
      else setStatus(`Save map: Done — ${JSON.stringify(resp)}`);
    } catch (err: any) {
      setStatus(`Save map: ERROR — ${err?.message ?? String(err)}`);
    }
  };

  const serializeMap = async () => {
    const callService = getCallService();
    if (!callService) return;

    try {
      setStatus(`Serializing "${serializeFile}"…`);
      const resp = (await callService(SRV.serialize, { filename: serializeFile })) as any;

      const result = resp?.result;
      if (result === 0) setStatus(`Serialize: OK (${serializeFile})`);
      else if (result === 255) setStatus("Serialize: FAILED_TO_WRITE_FILE");
      else setStatus(`Serialize: Done — ${JSON.stringify(resp)}`);
    } catch (err: any) {
      setStatus(`Serialize: ERROR — ${err?.message ?? String(err)}`);
    }
  };

  const deserializeMap = async () => {
    const callService = getCallService();
    if (!callService) return;

    try {
      setStatus(`Deserializing "${deserializeFile}"…`);
      const req = {
        filename: deserializeFile,
        match_type: matchType,
        initial_pose: { x: initX, y: initY, theta: initTheta },
      };
      const resp = await callService(SRV.deserialize, req);
      setStatus(`Deserialize: OK — ${JSON.stringify(resp)}`);
    } catch (err: any) {
      setStatus(`Deserialize: ERROR — ${err?.message ?? String(err)}`);
    }
  };

  const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{ border: "1px solid #333", borderRadius: 10, padding: 12 }}>
      <div style={{ fontWeight: 900, marginBottom: 10 }}>{title}</div>
      <div style={{ display: "grid", gap: 10 }}>{children}</div>
    </div>
  );

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 12, alignItems: "center" }}>
      <div style={{ opacity: 0.9 }}>{label}</div>
      <div>{children}</div>
    </div>
  );

  const Button = ({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "8px 12px",
        borderRadius: 10,
        border: "1px solid #555",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {label}
    </button>
  );

  const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} style={{ padding: 8, borderRadius: 10, border: "1px solid #555", width: "100%" }} />
  );

  return (
    <div style={{ height: "100%", padding: 12, fontFamily: "system-ui, sans-serif", overflow: "auto" }}>
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 950 }}>SLAM Toolbox</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              {isHealthy ? "Connected" : "Waiting for topics"} • {paused ? "Paused" : "Running"}
            </div>
          </div>
          <div style={{ fontSize: 12, border: "1px solid #333", borderRadius: 10, padding: "6px 10px" }}>
            {status}
          </div>
        </div>

        <details>
          <summary style={{ cursor: "pointer", fontWeight: 900 }}>Diagnostics</summary>
          <div style={{ marginTop: 10, fontSize: 12, border: "1px solid #333", borderRadius: 10, padding: 10 }}>
            <div style={{ fontWeight: 900, marginBottom: 8 }}>Detected SLAM topics</div>
            {slamTopics.length === 0 ? (
              <div style={{ opacity: 0.75 }}>None detected yet</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {slamTopics.map((t) => (
                  <li key={t.name}>
                    {t.name} <span style={{ opacity: 0.7 }}>({t.schemaName})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>

        <Card title="Mode / Control">
          <Row label="Pause new measurements">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <Button label="Pause" onClick={pauseToggle} disabled={paused} />
              <Button label="Resume" onClick={pauseToggle} disabled={!paused} />
            </div>
          </Row>

          <Row label="Manual loop closure">
            <Button label="Run" onClick={manualLoopClosure} />
          </Row>
        </Card>

        <Card title="Map">
          <Row label="Save map name">
            <div style={{ display: "flex", gap: 10 }}>
              <Input value={mapName} onChange={(e) => setMapName(e.target.value)} />
              <Button label="Save map" onClick={saveMap} />
            </div>
          </Row>

          <Row label="Clear changes">
            <Button label="Clear changes" onClick={clearChanges} />
          </Row>
        </Card>

        <Card title="Pose graph">
          <Row label="Serialize filename">
            <div style={{ display: "flex", gap: 10 }}>
              <Input value={serializeFile} onChange={(e) => setSerializeFile(e.target.value)} />
              <Button label="Serialize" onClick={serializeMap} />
            </div>
          </Row>

          <Row label="Deserialize filename">
            <div style={{ display: "flex", gap: 10 }}>
              <Input value={deserializeFile} onChange={(e) => setDeserializeFile(e.target.value)} />
              <Button label="Deserialize" onClick={deserializeMap} />
            </div>
          </Row>

          <Row label="Match type">
            <select
              value={matchType}
              onChange={(e) => setMatchType(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 10, border: "1px solid #555" }}
            >
              <option value={MATCH.UNSET}>UNSET (0)</option>
              <option value={MATCH.START_AT_FIRST_NODE}>Start at first node (1)</option>
              <option value={MATCH.START_AT_GIVEN_POSE}>Start at given pose (2)</option>
              <option value={MATCH.LOCALIZE_AT_POSE}>Localize at pose (3)</option>
            </select>
          </Row>

          <Row label="Initial pose (x, y, theta)">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <Input type="number" value={initX} onChange={(e) => setInitX(Number(e.target.value))} />
              <Input type="number" value={initY} onChange={(e) => setInitY(Number(e.target.value))} />
              <Input type="number" value={initTheta} onChange={(e) => setInitTheta(Number(e.target.value))} />
            </div>
          </Row>
        </Card>
      </div>
    </div>
  );
}

export function initSlamToolboxPanel(context: PanelExtensionContext): () => void {
  const root = createRoot(context.panelElement);
  root.render(<Panel context={context} />);
  return () => root.unmount();
}
