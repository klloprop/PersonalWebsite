(function (root) {
  "use strict";

  const load = typeof module !== "undefined" && module.exports;
  const virtuoso = load ? require("./oak_virtuoso.js") : root.NimbleOakVirtuoso;
  const classes = {
    Conduit: load ? require("./oak_conduit.js") : root.NimbleOakConduit,
    Homebrewer: load ? require("./oak_homebrewer.js") : root.NimbleOakHomebrewer,
    Shaman: load ? require("./oak_shaman.js") : root.NimbleOakShaman,
    Sharpshooter: load ? require("./oak_sharpshooter.js") : root.NimbleOakSharpshooter,
    Virtuoso: { ...virtuoso, starting: ["DEX WIL", 10, 17, "DEX STR", "Cheap Hides", "", "Rapier, Whip, Dagger", "Quill & Paper"],
      catalogs: { Panache: virtuoso.panache } }
  };
  if (load) module.exports = classes;
  else root.NimbleOakClasses = classes;
})(globalThis);
