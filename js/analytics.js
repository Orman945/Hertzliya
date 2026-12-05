/* Playtest event log. localStorage key: oyo_herzl_log_v1
   Each entry: { t: ISO time, playerId, v: game version, event, data } */
(function () {
  const KEY = "oyo_herzl_log_v1";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }

  const Analytics = {
    log(event, data) {
      const list = read();
      list.push({
        t: new Date().toISOString(),
        playerId: Game.Storage.data ? Game.Storage.data.playerId : null,
        v: Game.CONFIG.version,
        event,
        data: data || {}
      });
      const max = Game.CONFIG.analytics.maxEvents;
      if (list.length > max) list.splice(0, list.length - max);
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
      if (Game.Util.debug) console.log("[log]", event, data || {});
    },
    all() { return read(); },
    /* Copies the JSON to the clipboard and downloads a file. */
    exportLog() {
      const json = JSON.stringify(read(), null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(json).catch(() => {});
      }
      const blob = new Blob([json], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "herzl-log-" + Game.Storage.data.playerId + "-" + Game.Util.today() + ".json";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      return json;
    }
  };

  Game.Analytics = Analytics;
})();
