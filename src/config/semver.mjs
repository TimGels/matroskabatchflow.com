// SemVer 2.0.0: major.minor.patch, optional -prerelease, then optional +build.
// Core numbers and numeric prerelease identifiers forbid leading zeros, but build metadata allows them.
const pattern = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-((?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const maxCoreComponent = 2147483647;

/**
 * @param {string} value
 */
export function isSemVer(value) {
  const match = pattern.exec(value);
  // The app stores the three core components as Int32, but not prerelease identifiers.
  return match !== null && match.slice(1, 4).every(component => Number(component) <= maxCoreComponent);
}

/**
 * @param {string} value
 */
function parse(value) {
  const match = pattern.exec(value);
  if (!match) throw new Error(`Invalid SemVer version "${value}".`);
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    prerelease: match[4]?.split('.').map(identifier =>
      /^\d+$/.test(identifier) ? { numeric: true, value: BigInt(identifier) } : { numeric: false, value: identifier }),
  };
}

/**
 * @param {string} left
 * @param {string} right
 */
export function compareVersions(left, right) {
  const a = parse(left);
  const b = parse(right);
  for (const component of ['major', 'minor', 'patch']) {
    if (a[component] !== b[component]) return a[component] < b[component] ? -1 : 1;
  }

  if (!a.prerelease && !b.prerelease) return 0;
  if (!a.prerelease) return 1;
  if (!b.prerelease) return -1;

  const count = Math.max(a.prerelease.length, b.prerelease.length);
  for (let index = 0; index < count; index++) {
    const leftIdentifier = a.prerelease[index];
    const rightIdentifier = b.prerelease[index];
    if (!leftIdentifier) return -1;
    if (!rightIdentifier) return 1;
    if (leftIdentifier.numeric && rightIdentifier.numeric) {
      if (leftIdentifier.value !== rightIdentifier.value) return leftIdentifier.value < rightIdentifier.value ? -1 : 1;
    } else if (leftIdentifier.numeric !== rightIdentifier.numeric) {
      return leftIdentifier.numeric ? -1 : 1;
    } else if (leftIdentifier.value !== rightIdentifier.value) {
      return leftIdentifier.value < rightIdentifier.value ? -1 : 1;
    }
  }
  return 0;
}
