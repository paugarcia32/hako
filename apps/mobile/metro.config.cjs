const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Workspace packages are read from source (`@hako/source`), written as ESM with `.js` specifiers
// that point at `.ts` and `.tsx` files.
config.resolver.unstable_conditionNames = [
  "@hako/source",
  ...(config.resolver.unstable_conditionNames ?? []),
];
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = resolveRequest ?? context.resolveRequest;
  if (moduleName.startsWith(".") && moduleName.endsWith(".js")) {
    try {
      return resolve(context, moduleName.slice(0, -".js".length), platform);
    } catch {
      // Not a TypeScript file: a real `.js` module.
    }
  }
  return resolve(context, moduleName, platform);
};

module.exports = config;
