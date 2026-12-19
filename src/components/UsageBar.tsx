import type { UsageInfo } from "../types";
import { formatUsageError } from "../lib/usageError";
import { useLanguage } from "../lib/i18n";

interface UsageBarProps {
  usage?: UsageInfo;
  loading?: boolean;
}

function formatResetTime(resetAt: number | null | undefined, isZh: boolean): string {
  if (!resetAt) return "";
  const now = Math.floor(Date.now() / 1000);
  const diff = resetAt - now;
  if (diff <= 0) return isZh ? "立即" : "now";
  if (diff < 60) return isZh ? `${diff}秒` : `${diff}s`;
  if (diff < 3600) return isZh ? `${Math.floor(diff / 60)}分钟` : `${Math.floor(diff / 60)}m`;
  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  return isZh ? `${hours}小时 ${minutes}分钟` : `${hours}h ${minutes}m`;
}

function formatExactResetTime(
  resetAt: number | null | undefined,
  isZh: boolean,
  locale: string
): string {
  if (!resetAt) return "";

  const date = new Date(resetAt * 1000);
  if (isZh) {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }
  const month = new Intl.DateTimeFormat(locale, { month: "long" }).format(date);
  const day = date.getDate();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = date.getHours() >= 12 ? "PM" : "AM";
  const hour12 = date.getHours() % 12 || 12;

  return `${month} ${day}, ${hour12}:${minutes} ${period}`;
}

function formatWindowDuration(minutes: number | null | undefined, isZh: boolean): string {
  if (!minutes) return "";
  if (minutes < 60) return isZh ? `${minutes}分钟` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return isZh ? `${hours}小时` : `${hours}h`;
  return isZh ? `${Math.floor(hours / 24)}天` : `${Math.floor(hours / 24)}d`;
}

function localizeUsageError(
  error: string,
  isZh: boolean
): { title: string; message: string } {
  const formatted = formatUsageError(error);
  if (!isZh) return formatted;

  switch (formatted.title) {
    case "Switcher sign-in needs renewal":
      return {
        title: "Switcher 登录已失效，需重新添加",
        message: "无法续期已保存的登录态。请在 Switcher 中移除该账号后重新添加；其他应用可能仍保持登录。",
      };
    case "Rate limited, try again later":
      return {
        title: "请求频率受限，请稍后重试",
        message: "用量服务正在限流，已保存的登录凭据不一定失效。",
      };
    case "Usage format changed":
      return {
        title: "用量返回格式已变更",
        message: "账号可能仍处于登录状态，但 Switcher 无法解析当前用量响应。",
      };
    case "Usage check unsuccessful":
      return {
        title: "用量查询未成功",
        message: "本次请求失败，但暂不能说明登录态失效。请先重试再决定是否重新登录。",
      };
    default:
      return { title: "无法获取用量", message: formatted.message };
  }
}

function RateLimitBar({
  label,
  usedPercent,
  windowMinutes,
  resetsAt,
  isZh,
  locale,
}: {
  label: string;
  usedPercent: number;
  windowMinutes?: number | null;
  resetsAt?: number | null;
  isZh: boolean;
  locale: string;
}) {
  // Calculate remaining percentage
  const remainingPercent = Math.max(0, 100 - usedPercent);
  
  // Color based on remaining (green = plenty left, red = almost none left)
  const colorClass =
    remainingPercent <= 10
      ? "bg-red-500"
      : remainingPercent <= 30
        ? "bg-amber-500"
        : "bg-emerald-500";

  const windowLabel = formatWindowDuration(windowMinutes, isZh);
  const resetLabel = formatResetTime(resetsAt, isZh);
  const exactResetLabel = formatExactResetTime(resetsAt, isZh, locale);

  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span>{windowLabel ? (isZh ? `${windowLabel}限额` : `${windowLabel} limit`) : label}</span>
        <span>
          {isZh ? `剩余 ${remainingPercent.toFixed(0)}%` : `${remainingPercent.toFixed(0)}% left`}
          {resetLabel &&
            (isZh
              ? resetLabel === "立即"
                ? " · 即将重置"
                : ` · ${resetLabel}后重置`
              : ` • resets ${resetLabel}`)}
          {resetLabel && exactResetLabel && ` (${exactResetLabel})`}
        </span>
      </div>
      <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${Math.min(remainingPercent, 100)}%` }}
        ></div>
      </div>
    </div>
  );
}

export function UsageBar({ usage, loading }: UsageBarProps) {
  const { isZh, locale, tr } = useLanguage();

  if (loading && !usage) {
    return (
      <div className="space-y-2">
        <div className="text-xs text-gray-400 dark:text-gray-500 italic animate-pulse">
          {tr("正在获取用量...", "Fetching usage...")}
        </div>
        <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden animate-pulse">
          <div className="h-full w-2/3 bg-gray-200 dark:bg-gray-700"></div>
        </div>
      </div>
    );
  }

  if (!usage) {
    return (
      <div className="text-xs text-gray-400 dark:text-gray-500 italic py-1 animate-pulse">
        {tr("正在获取用量...", "Fetching usage...")}
      </div>
    );
  }

  if (usage.error) {
    const { title, message } = localizeUsageError(usage.error, isZh);
    return (
      <div className="py-1 text-xs text-gray-500 dark:text-gray-400" role="status">
        <div className="font-medium text-gray-700 dark:text-gray-300">{title}</div>
        <div>{message}</div>
      </div>
    );
  }

  const hasPrimary = usage.primary_used_percent !== null && usage.primary_used_percent !== undefined;
  const hasSecondary = usage.secondary_used_percent !== null && usage.secondary_used_percent !== undefined;

  if (!hasPrimary && !hasSecondary) {
    return (
      <div className="text-xs text-gray-400 dark:text-gray-500 italic py-1">
        {tr("暂无额度限制数据", "No rate limit data")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {hasPrimary && (
        <RateLimitBar
          label={tr("5小时限额", "5h Limit")}
          usedPercent={usage.primary_used_percent!}
          windowMinutes={usage.primary_window_minutes}
          resetsAt={usage.primary_resets_at}
          isZh={isZh}
          locale={locale}
        />
      )}
      {hasSecondary && (
        <RateLimitBar
          label={tr("每周限额", "Weekly Limit")}
          usedPercent={usage.secondary_used_percent!}
          windowMinutes={usage.secondary_window_minutes}
          resetsAt={usage.secondary_resets_at}
          isZh={isZh}
          locale={locale}
        />
      )}
      {usage.credits_balance && (
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {tr("额度余额：", "Credits: ")}
          {usage.credits_balance}
        </div>
      )}
    </div>
  );
}
