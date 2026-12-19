import { useState } from "react";
import { invokeBackend } from "../lib/platform";
import type { RecoveryState } from "../lib/sessionRecovery";
import { useLanguage } from "../lib/i18n";

export function SessionRecoveryPanel({ state, onDismiss }: {
  state: RecoveryState;
  onDismiss: () => void;
}) {
  const { isZh, tr } = useLanguage();
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const report = state.status === "complete" ? state.report : null;

  const openConversation = async (sessionId: string) => {
    setOpeningId(sessionId);
    setOpenError(null);
    try {
      await invokeBackend("open_codex_recovery_conversation", { sessionId });
    } catch (error) {
      setOpenError(
        isZh
          ? `无法打开会话 ${sessionId}：${String(error)}`
          : `Could not open conversation ${sessionId}: ${String(error)}`
      );
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <section aria-label={tr("会话恢复", "Conversation recovery")} className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-semibold">{tr("会话恢复", "Conversation recovery")}</h2>
        {state.status !== "running" && (
          <button onClick={onDismiss} className="text-sm text-gray-600 underline dark:text-gray-300">{tr("关闭恢复报告", "Dismiss recovery report")}</button>
        )}
      </div>
      <div role="status" aria-live="polite" className="mt-2 text-sm text-gray-700 dark:text-gray-200">
        {state.status === "running" && (
          <>
            <p>{state.progress.current_session_id
              ? tr(`正在检查第 ${state.progress.completed + 1}/${state.progress.total} 个会话…`, `Checking ${state.progress.completed + 1} of ${state.progress.total} conversations…`)
              : tr(`已检查 ${state.progress.completed}/${state.progress.total} 个会话…`, `${state.progress.completed} of ${state.progress.total} conversations checked…`)}</p>
            <progress aria-label={tr("恢复进度", "Recovery progress")} value={state.progress.completed} max={Math.max(1, state.progress.total)} className="mt-2 h-2 w-full accent-orange-600" />
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{tr("恢复检查最长运行两分钟，排队中的消息仍可能稍后开始执行。", "Recovery checks run for up to two minutes. Queued messages may still start afterward.")}</p>
          </>
        )}
        {state.status === "error" && <p className="text-red-600 dark:text-red-300">{state.message}</p>}
        {report && (
          <>
            <p>{report.resumed.length + report.skipped.length + report.failed.length === 0
              ? tr("未发现需要恢复的会话。", "No conversations needing recovery were found.")
              : tr(
                  `已续接 ${report.resumed.length} 个会话，${report.skipped.length} 个无需恢复，${report.failed.length} 个需要手动处理。`,
                  `Started continuation for ${report.resumed.length} conversation${report.resumed.length === 1 ? "" : "s"}. ${report.skipped.length} no longer need recovery. ${report.failed.length} need attention.`
                )}</p>
            {report.timed_out && <p className="mt-2 text-amber-700 dark:text-amber-300">{tr("已达到两分钟恢复时限。待发送消息和回执已保留，打开对应会话后可能会继续执行。", "The two-minute recovery limit was reached. Any pending messages and their receipts were kept; opening a conversation may start its queued continuation.")}</p>}
          </>
        )}
      </div>
      {!!report?.failed.length && (
        <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto">
          {report.failed.map((failure) => (
            <li key={failure.session_id} className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
              <p className="break-all font-mono text-xs">{failure.session_id}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-gray-600 dark:text-gray-300">{failure.reason}</p>
              <button onClick={() => void openConversation(failure.session_id)} disabled={openingId !== null} className="mt-2 rounded-md border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700">
                {openingId === failure.session_id ? tr("正在打开…", "Opening…") : tr("打开会话", "Open conversation")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {openError && <p role="alert" className="mt-3 break-words text-sm text-red-600 dark:text-red-300">{openError}</p>}
    </section>
  );
}
