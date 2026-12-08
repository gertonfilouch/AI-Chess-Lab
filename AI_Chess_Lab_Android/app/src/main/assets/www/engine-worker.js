/* Stockfish.js 19.0.1 lite single-threaded.
   The worker bootstrap loads the matching JS/WASM files from jsDelivr.
   If the package layout changes, update this versioned path. */
self.Module = self.Module || {};
self.Module.locateFile = function (path) {
  return "https://cdn.jsdelivr.net/npm/stockfish@19.0.1/bin/" + path;
};
importScripts("https://cdn.jsdelivr.net/npm/stockfish@19.0.1/bin/stockfish-19-lite-single.js");
