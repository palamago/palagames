import fs from "fs";
import path from "path";
import type { NextConfig } from "next";

/**
 * Raíz de esta app (carpeta `palagames/`), no la del repo/workspace padre.
 * Así Next deja de resolver/vigilar lockfiles y carpetas hermanas bajo `workspaces/`.
 */
const projectRoot = path.resolve(__dirname);

const basePath = process.env.BASE_PATH?.trim() || "";

/** Solo cadenas: el schema de Webpack que usa Next no admite mezclar RegExp en `ignored[]`. */
function stringIgnoresFrom(value: unknown): string[] {
  if (typeof value === "string" && value.length > 0) return [value];
  if (Array.isArray(value)) {
    return value.filter((x): x is string => typeof x === "string" && x.length > 0);
  }
  return [];
}

/** En dev con Webpack, deja de vigilar hermanos del padre (otros repos / lockfiles en `workspaces/`). */
function restrictWebpackWatchToProjectRoot(config: {
  watchOptions?: { ignored?: unknown };
}): void {
  const parentDir = path.dirname(projectRoot);
  const folderName = path.basename(projectRoot);
  if (parentDir === projectRoot) return;

  const siblingPaths: string[] = [];
  try {
    for (const ent of fs.readdirSync(parentDir, { withFileTypes: true })) {
      if (ent.name === folderName) continue;
      siblingPaths.push(path.join(parentDir, ent.name));
    }
  } catch {
    return;
  }

  const prevStrings = stringIgnoresFrom(config.watchOptions?.ignored);
  const nodeModulesFallback =
    prevStrings.length === 0 ? (["**/node_modules/**"] as const) : [];

  config.watchOptions = {
    ...config.watchOptions,
    ignored: [...prevStrings, ...nodeModulesFallback, ...siblingPaths],
  };
}

const nextConfig: NextConfig = {
  output: "export",
  ...(basePath ? { basePath } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
  webpack: (config, { dev }) => {
    if (dev) restrictWebpackWatchToProjectRoot(config);
    return config;
  },
};

export default nextConfig;
