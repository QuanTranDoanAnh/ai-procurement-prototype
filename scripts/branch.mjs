// Branch names of this repository. Every slice, and every documentation-only change, is done on its own branch:
//   <feature|docs>/YYYYMMDD_NN_<summary>
//     feature   the branch changes code;  docs  the branch changes documents only
//     YYYYMMDD  local date on which the branch is opened
//     NN        running number of the branches opened on that date, starting at 01 each day
//     summary   lower-case words joined by hyphens that say what the branch contains
//
//   node scripts/branch.mjs next <feature|docs> <summary>     prints the name the next branch would get
//   node scripts/branch.mjs create <feature|docs> <summary>   creates the branch from the default branch and switches to it
//   node scripts/branch.mjs check [feature|docs]              exit code 1 if the current branch breaks the convention
import { pathToFileURL } from "node:url";
import { git, guardrails } from "./lib/common.mjs";

export const BRANCH_PATTERN = /^(feature|docs)\/(\d{8})_(\d{2})_([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SUMMARY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SUMMARY_MAX = 48;

export const currentBranch = () => git(["rev-parse", "--abbrev-ref", "HEAD"]);
export const defaultBranch = () => guardrails().git?.defaultBranch ?? "main";

/** Local date as YYYYMMDD. */
export function today(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/** Names of all local and remote branches, without the remote prefix. */
function allBranches() {
  const out = git(["for-each-ref", "--format=%(refname:short)", "refs/heads", "refs/remotes"]) ?? "";
  return [...new Set(out.split("\n").map((name) => name.trim().replace(/^[^/]+\/(?=(feature|docs)\/)/, "")).filter(Boolean))];
}

/** The name the next branch gets today. Throws when type or summary break the convention. */
export function nextBranchName(type, summary) {
  if (!["feature", "docs"].includes(type)) throw new Error('The type must be "feature" (code changes) or "docs" (documents only).');
  if (!summary || !SUMMARY_PATTERN.test(summary)) throw new Error("The summary must be lower-case letters and digits, words joined by single hyphens, for example s1-purchase-order-readiness.");
  if (summary.length > SUMMARY_MAX) throw new Error(`The summary is ${summary.length} characters long; the limit is ${SUMMARY_MAX}.`);
  const date = today();
  const numbers = allBranches().map((name) => name.match(BRANCH_PATTERN)).filter((m) => m && m[2] === date).map((m) => Number(m[3]));
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
  if (next > 99) throw new Error("More than 99 branches were opened today.");
  return `${type}/${date}_${String(next).padStart(2, "0")}_${summary}`;
}

/** Null when the current branch follows the convention (and has the wanted type), otherwise the reason. */
export function branchProblem({ type = null } = {}) {
  const branch = currentBranch();
  if (branch === null) return null; // not a git repository: nothing to check
  const match = branch.match(BRANCH_PATTERN);
  if (!match) return `The current branch "${branch}" does not follow the convention <feature|docs>/YYYYMMDD_NN_<summary>.`;
  if (type && match[1] !== type) return `The current branch "${branch}" is a ${match[1]} branch; a ${type} branch is needed here.`;
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, type, summary] = process.argv.slice(2);
  try {
    if (command === "next") console.log(nextBranchName(type, summary));
    else if (command === "create") {
      const name = nextBranchName(type, summary);
      if (git(["status", "--porcelain", "--untracked-files=no"])) throw new Error("There are uncommitted changes. Commit them on their own branch before opening a new one.");
      const base = defaultBranch();
      if (git(["rev-parse", "--verify", "--quiet", base]) === null) throw new Error(`The default branch "${base}" does not exist.`);
      if (git(["switch", "-c", name, base]) === null) throw new Error(`git could not create the branch ${name}.`);
      console.log(`Created and switched to ${name} (from ${base}).`);
    } else if (command === "check") {
      const problem = branchProblem({ type: type ?? null });
      if (problem) throw new Error(`${problem}\nOpen a branch with: node scripts/branch.mjs create <feature|docs> <summary>`);
      console.log(`Branch ok: ${currentBranch() ?? "not a git repository"}`);
    } else throw new Error("Use: next <feature|docs> <summary>, create <feature|docs> <summary>, or check [feature|docs].");
  } catch (error) { console.error(error.message); process.exit(1); }
}
