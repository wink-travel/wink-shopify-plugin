/**
 * Wink App Embed — companion script
 *
 * Reads block settings values that are rendered into the DOM by the
 * wink_embed.liquid block, and makes them available on the window
 * for any Wink custom elements that need runtime configuration.
 *
 * This script is intentionally minimal; the heavy lifting is done by
 * elements.js loaded from the Wink CDN.
 */

(function () {
  "use strict";

  /**
   * Find the <wink-app-loader> element and forward its attributes
   * to window.__wink so that elements rendered later on the page can
   * read the configuration without re-querying the DOM.
   */
  function initWinkConfig() {
    const loader = document.querySelector("wink-app-loader");
    if (!loader) {
      return;
    }

    const clientId = loader.getAttribute("client-id") || "";
    const environment = loader.getAttribute("environment") || "production";

    if (!clientId) {
      console.warn("[Wink] client-id attribute is empty on <wink-app-loader>.");
      return;
    }

    window.__wink = {
      clientId,
      environment,
      cdnBase:
        environment === "staging"
          ? "https://staging-elements.wink.travel"
          : "https://elements.wink.travel",
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWinkConfig);
  } else {
    initWinkConfig();
  }
})();
