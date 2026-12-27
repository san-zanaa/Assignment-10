import path from "node:path"

const reservedDirectories = ["public", "static"]

function overlaps(left, right) {
  return left === right || left.startsWith(`${right}${path.sep}`) || right.startsWith(`${left}${path.sep}`)
}

export function validateDistDir(value, root = process.cwd()) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("NEXT_DIST_DIR must be a non-empty relative path.")
  }

  const configured = value.trim()
  if (path.isAbsolute(configured) || /^[A-Za-z]:/.test(configured) || configured.includes("\\")) {
    throw new Error("NEXT_DIST_DIR must be a relative path using forward slashes.")
  }

  const segments = configured.split("/")
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) {
    throw new Error("NEXT_DIST_DIR cannot contain empty, current, or parent path segments.")
  }

  const rootPath = path.resolve(root)
  const resolved = path.resolve(rootPath, ...segments)
  if (resolved === rootPath || !resolved.startsWith(`${rootPath}${path.sep}`)) {
    throw new Error("NEXT_DIST_DIR must stay inside the project directory.")
  }

  for (const reserved of reservedDirectories) {
    const reservedPath = path.resolve(rootPath, reserved)
    if (overlaps(resolved, reservedPath)) {
      throw new Error(`NEXT_DIST_DIR cannot overlap the ${reserved} directory.`)
    }
  }

  return configured
}
