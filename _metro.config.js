const path = require("path");

// NOTE: Only watch the specific local module folder (avoid watching entire workspace)
// commented lines are for local dev of the module
const projectRoot = __dirname;
const localModulePath = path.resolve(projectRoot, "..", "expo-rotation-module");

module.exports = {
  projectRoot,
  watchFolders: [localModulePath],
  resolver: {
    extraNodeModules: {
      "expo-rotation-module": localModulePath,
    },
    // NOTE: Restrict module resolution to the app's node_modules and the local module's node_modules
    nodeModulesPaths: [
      path.resolve(projectRoot, "node_modules"),
      path.resolve(localModulePath, "node_modules"),
    ],
  },
};
