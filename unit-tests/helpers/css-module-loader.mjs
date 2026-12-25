// Node ne lit pas les modules CSS : chaque classe garde son propre nom.
// Ce chargeur est limité au processus de test.
export async function load(url, context, nextLoad) {
  if (url.endsWith(".module.css")) {
    return {
      format: "module",
      shortCircuit: true,
      source: "export default new Proxy({}, { get: (_, name) => name });",
    };
  }
  return nextLoad(url, context);
}
