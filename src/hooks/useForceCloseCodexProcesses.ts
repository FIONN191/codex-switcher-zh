import { useCallback, useState } from "react";
import type { CodexProcessInfo } from "../types";
import { invokeBackend } from "../lib/platform";
import { useLanguage } from "../lib/i18n";

interface KillCodexProcessesResult {
  targeted_count: number;
  killed_pids: number[];
  failed_pids: number[];
  reopen_token?: string | null;
}

interface UseForceCloseCodexProcessesOptions {
  processCount: number;
  checkProcesses: () => Promise<CodexProcessInfo | null>;
  showToast: (message: string, isError?: boolean) => void;
  formatError: (err: unknown) => string;
}

export function useForceCloseCodexProcesses({
  processCount,
  checkProcesses,
  showToast,
  formatError,
}: UseForceCloseCodexProcessesOptions) {
  const { tr } = useLanguage();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isForceClosing, setIsForceClosing] = useState(false);

  const closeCodexProcesses = useCallback(async (reopenDesktop = false, forceClose = false) => {
    try {
      setIsForceClosing(true);

      const result = await invokeBackend<KillCodexProcessesResult>(
        "kill_codex_processes",
        { reopenDesktop, forceClose }
      );
      const latestProcessInfo = await checkProcesses();
      const remainingCount = latestProcessInfo?.count ?? processCount;
      const closedCount = Math.max(0, processCount - remainingCount);

      if (!latestProcessInfo) {
        showToast(
          tr("无法确认 Codex 是否已关闭，已跳过账号切换和重新打开。", "Could not verify that Codex closed. Account switching and reopening were skipped."),
          true
        );
      } else if (result.targeted_count === 0) {
        showToast(tr("未检测到运行中的 Codex 进程。", "No running Codex processes found."));
      } else if (remainingCount === 0) {
        showToast(
          tr(
            `${forceClose ? "已强制关闭" : "已关闭"} ${processCount} 个 Codex 会话。`,
            `${forceClose ? "Force closed" : "Closed"} ${processCount} Codex session${processCount === 1 ? "" : "s"}.`
          )
        );
      } else if (closedCount > 0) {
        showToast(
          tr(
            `${forceClose ? "已强制关闭" : "已关闭"} ${closedCount}/${processCount} 个 Codex 会话，仍有 ${remainingCount} 个在运行。`,
            `${forceClose ? "Force closed" : "Closed"} ${closedCount}/${processCount} Codex sessions. ${remainingCount} still running.`
          ),
          true
        );
      } else {
        showToast(
          tr(
            `无法${forceClose ? "强制关闭" : "正常关闭"}剩余的 ${remainingCount} 个 Codex 会话。`,
            `Could not ${forceClose ? "force close" : "gracefully close"} ${remainingCount} Codex session${remainingCount === 1 ? "" : "s"}.`
          ),
          true
        );
      }

      return { processInfo: latestProcessInfo, reopenToken: result.reopen_token ?? null };
    } catch (err) {
      console.error("Failed to close Codex processes:", err);
      showToast(tr(`关闭失败：${formatError(err)}`, `Close failed: ${formatError(err)}`), true);
      return null;
    } finally {
      setConfirmOpen(false);
      setIsForceClosing(false);
    }
  }, [checkProcesses, formatError, processCount, showToast, tr]);

  return {
    forceCloseConfirmOpen: confirmOpen,
    setForceCloseConfirmOpen: setConfirmOpen,
    isForceClosingCodex: isForceClosing,
    closeCodexProcesses,
  };
}
