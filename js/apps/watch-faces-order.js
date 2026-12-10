(function () {
  "use strict";

  const ORDER_KEY = "kronoview_watch_faces_order_v1";

  function getOrder() {
    try {
      const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");
      return Array.isArray(saved)
        ? saved.filter((faceId) => typeof faceId === "string")
        : [];
    } catch (error) {
      console.warn("[KronoWatchOrder] No se pudo leer el orden guardado.", error);
      return [];
    }
  }

  function setOrder(faceIds) {
    if (!Array.isArray(faceIds)) {
      throw new TypeError("El orden de carátulas debe ser una lista de IDs.");
    }
    const uniqueIds = [...new Set(faceIds.filter((faceId) => typeof faceId === "string"))];
    localStorage.setItem(ORDER_KEY, JSON.stringify(uniqueIds));
    return uniqueIds;
  }

  window.KronoWatchOrder = { getOrder, setOrder };
})();
