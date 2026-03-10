"use client";

import { useState, useEffect, useCallback } from "react";
import { CreditCard, Check, Zap } from "lucide-react";
import { Plan, Subscription } from "../../../lib/types";
import { getPlans } from "../../../lib/api/plans";
import { getMySubscription, initiateSubscription } from "../../../lib/api/subscriptions";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatDate } from "../../../lib/utils";

export default function SubscriptionPage() {
  const { error: toastError } = useNotification();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, subRes] = await Promise.allSettled([
        getPlans(),
        getMySubscription(),
      ]);

      if (plansRes.status === "fulfilled") {
        const raw = plansRes.value;
        setPlans(Array.isArray(raw) ? raw : []);
      }
      if (subRes.status === "fulfilled") {
        setSubscription(subRes.value);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleUpgrade(plan: Plan) {
    if (!plan.price_monthly_usd) return;
    setUpgrading(plan._id);
    try {
      const callbackUrl = `${window.location.origin}/subscription/verify`;
      const res = await initiateSubscription(plan._id, callbackUrl);
      window.location.href = res.authorization_url;
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to initiate payment");
      setUpgrading(null);
    }
  }

  if (loading) return <PageSpinner />;

  const currentPlanSlug = subscription?.plan?.slug;

  // Determine "most popular" — highest-priced paid plan that is not ultimate
  const activePaidPlans = plans
    .filter((p) => p.is_active && !!p.price_monthly_usd && p.slug !== "ultimate")
    .sort((a, b) => (b.price_monthly_usd ?? 0) - (a.price_monthly_usd ?? 0));
  const mostPopularSlug = activePaidPlans[0]?.slug ?? null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">

      {/* ── Hero Banner ──────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-6 lg:p-8 text-white">
        {/* Dot grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {/* Glow blobs */}
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute right-24 bottom-0 w-36 h-36 rounded-full bg-white/5 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0 backdrop-blur-sm">
              <CreditCard size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Subscription</h1>
              <p className="text-brand-200/70 text-sm mt-0.5">Manage your plan and billing</p>
            </div>
          </div>

          {/* Inline stat chips */}
          {subscription && (
            <div className="flex flex-wrap gap-2 mt-1">
              <div className="flex items-center gap-2 bg-white/[0.08] border border-white/[0.12] rounded-xl px-3 py-2 backdrop-blur-sm">
                <span className="text-[11px] font-medium text-brand-200/80">Current Plan</span>
                <span className="text-sm font-bold text-white">{subscription.plan?.name ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/[0.08] border border-white/[0.12] rounded-xl px-3 py-2 backdrop-blur-sm">
                <span className="text-[11px] font-medium text-brand-200/80">Status</span>
                <span className={`text-sm font-bold ${subscription.is_active ? "text-emerald-300" : "text-red-300"}`}>
                  {subscription.is_active ? "Active" : "Expired"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Current Plan Card ────────────────────────────────── */}
      {subscription && (
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 text-white rounded-2xl p-6">
          {/* Dot grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          {/* Glow blob */}
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-brand-500/15 blur-3xl pointer-events-none" />

          <div className="relative">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="text-brand-200 text-[11px] font-semibold uppercase tracking-[0.1em] mb-1">Current Plan</p>
                <h2 className="text-2xl font-bold text-white leading-tight">{subscription.plan?.name ?? "—"}</h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                  subscription.is_active
                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/20"
                    : "bg-red-500/20 text-red-200 border-red-400/20"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${subscription.is_active ? "bg-emerald-400" : "bg-red-400"}`} />
                {subscription.is_active ? "Active" : "Expired"}
              </span>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              {[
                {
                  label: "Expires",
                  value: subscription.expires_at ? formatDate(subscription.expires_at) : "No expiry",
                },
                {
                  label: "Sales today",
                  value: `${subscription.usage?.daily_sales ?? 0}${subscription.limits?.sales_per_day ? ` / ${subscription.limits.sales_per_day}` : ""}`,
                },
                {
                  label: "Bot replies today",
                  value: `${subscription.usage?.daily_bot_replies ?? 0}${subscription.limits?.bot_replies_per_day ? ` / ${subscription.limits.bot_replies_per_day}` : ""}`,
                },
                {
                  label: "Started",
                  value: subscription.started_at ? formatDate(subscription.started_at) : "—",
                },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/10 rounded-xl p-3 border border-white/10">
                  <p className="text-brand-200/70 text-[11px] font-medium mb-1">{stat.label}</p>
                  <p className="text-white font-semibold text-sm leading-tight">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Usage progress bar */}
            {subscription.limits?.sales_per_day && (
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-brand-200/70 font-medium">Daily sales usage</span>
                  <span className="text-white font-semibold">
                    {Math.min(100, Math.round(((subscription.usage?.daily_sales ?? 0) / subscription.limits.sales_per_day) * 100))}%
                  </span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-emerald-300 rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(100, ((subscription.usage?.daily_sales ?? 0) / subscription.limits.sales_per_day) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Available Plans ──────────────────────────────────── */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Choose Your Plan</h2>
          <p className="text-sm text-gray-500 mt-0.5">Upgrade or change your subscription at any time</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.filter((p) => p.is_active).map((plan) => {
            const isCurrent = plan.slug === currentPlanSlug;
            const isPopular = plan.slug === mostPopularSlug && !isCurrent;
            return (
              <PlanCard
                key={plan._id}
                plan={plan}
                isCurrent={isCurrent}
                isPopular={isPopular}
                onUpgrade={handleUpgrade}
                upgrading={upgrading === plan._id}
              />
            );
          })}
          {plans.length === 0 && (
            <div className="col-span-3 text-center text-gray-400 py-10 text-sm">
              No plans available. Contact support.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  isCurrent,
  isPopular,
  onUpgrade,
  upgrading,
}: {
  plan: Plan;
  isCurrent: boolean;
  isPopular: boolean;
  onUpgrade: (p: Plan) => void;
  upgrading: boolean;
}) {
  const isPaid = !!plan.price_monthly_usd;
  const isUltimate = plan.slug === "ultimate";

  if (isUltimate) {
    return (
      <div className="relative flex flex-col gap-5 rounded-2xl p-6 bg-gradient-to-br from-gray-900 to-gray-800 text-white overflow-hidden">
        {/* Subtle dot grid */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        {isCurrent && (
          <span className="absolute top-3 right-3 z-10">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/20">
              Current Plan
            </span>
          </span>
        )}

        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400/20 flex items-center justify-center">
              <Zap size={16} className="text-amber-400" />
            </div>
            <h3 className="font-bold text-white text-lg">{plan.name}</h3>
          </div>
          {plan.description && <p className="text-sm text-gray-400">{plan.description}</p>}
        </div>

        <div className="relative">
          {plan.price_monthly_usd ? (
            <p className="text-3xl font-bold text-white">
              ${plan.price_monthly_usd}
              <span className="text-sm font-normal text-gray-400">/mo</span>
            </p>
          ) : (
            <p className="text-2xl font-bold text-white">Free</p>
          )}
        </div>

        <ul className="relative space-y-2 flex-1">
          {plan.sales_per_day !== null ? (
            <li className="flex items-center gap-2 text-sm text-gray-300">
              <Check size={14} className="text-amber-400 flex-shrink-0" />
              {plan.sales_per_day} sales per day
            </li>
          ) : (
            <li className="flex items-center gap-2 text-sm text-gray-300">
              <Check size={14} className="text-amber-400 flex-shrink-0" />
              Unlimited sales
            </li>
          )}
          {plan.bot_replies_per_day !== null ? (
            <li className="flex items-center gap-2 text-sm text-gray-300">
              <Check size={14} className="text-amber-400 flex-shrink-0" />
              {plan.bot_replies_per_day?.toLocaleString()} bot replies/day
            </li>
          ) : (
            <li className="flex items-center gap-2 text-sm text-gray-300">
              <Check size={14} className="text-amber-400 flex-shrink-0" />
              Unlimited bot replies
            </li>
          )}
          {plan.cost_percent_per_sale_usd && (
            <li className="flex items-center gap-2 text-sm text-gray-300">
              <Check size={14} className="text-amber-400 flex-shrink-0" />
              {plan.cost_percent_per_sale_usd}% per sale
            </li>
          )}
        </ul>

        <div className="relative">
          <button
            className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
              isCurrent
                ? "bg-white/10 text-gray-300 border border-white/10 cursor-default"
                : isPaid
                ? "bg-amber-400 hover:bg-amber-300 text-gray-900"
                : "bg-white/10 text-gray-300 border border-white/10 cursor-default"
            }`}
            disabled={isCurrent || !isPaid}
            onClick={() => !isCurrent && isPaid && onUpgrade(plan)}
          >
            {isCurrent ? "Current plan" : isPaid ? "Upgrade" : "Free trial"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col gap-5 rounded-2xl p-6 overflow-hidden transition-shadow hover:shadow-md ${
        isCurrent
          ? "border-2 border-brand-600 bg-brand-50/30"
          : "bg-white border border-gray-100 shadow-sm"
      }`}
    >
      {/* Most Popular badge */}
      {isPopular && (
        <span className="absolute top-3 right-3">
          <span className="inline-flex items-center text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand-700 text-white">
            Most Popular
          </span>
        </span>
      )}
      {isCurrent && (
        <span className="absolute top-3 right-3">
          <Badge variant="brand">Current Plan</Badge>
        </span>
      )}

      <div>
        <h3 className="font-bold text-gray-900 text-lg mb-1">{plan.name}</h3>
        {plan.description && <p className="text-sm text-gray-500">{plan.description}</p>}
      </div>

      <div>
        {plan.price_monthly_usd ? (
          <p className="text-3xl font-bold text-gray-900">
            ${plan.price_monthly_usd}
            <span className="text-sm font-normal text-gray-500">/mo</span>
          </p>
        ) : (
          <p className="text-2xl font-bold text-gray-900">Free</p>
        )}
      </div>

      <ul className="space-y-2 flex-1">
        {plan.sales_per_day !== null ? (
          <li className="flex items-center gap-2 text-sm text-gray-600">
            <Check size={14} className="text-brand-600 flex-shrink-0" />
            {plan.sales_per_day} sales per day
          </li>
        ) : (
          <li className="flex items-center gap-2 text-sm text-gray-600">
            <Check size={14} className="text-brand-600 flex-shrink-0" />
            Unlimited sales
          </li>
        )}
        {plan.bot_replies_per_day !== null ? (
          <li className="flex items-center gap-2 text-sm text-gray-600">
            <Check size={14} className="text-brand-600 flex-shrink-0" />
            {plan.bot_replies_per_day?.toLocaleString()} bot replies/day
          </li>
        ) : (
          <li className="flex items-center gap-2 text-sm text-gray-600">
            <Check size={14} className="text-brand-600 flex-shrink-0" />
            Unlimited bot replies
          </li>
        )}
        {plan.cost_percent_per_sale_usd && (
          <li className="flex items-center gap-2 text-sm text-gray-600">
            <Check size={14} className="text-brand-600 flex-shrink-0" />
            {plan.cost_percent_per_sale_usd}% per sale
          </li>
        )}
      </ul>

      <Button
        variant={isCurrent ? "outline" : "primary"}
        className="w-full"
        disabled={isCurrent || !isPaid}
        loading={upgrading}
        onClick={() => !isCurrent && isPaid && onUpgrade(plan)}
      >
        {isCurrent ? "Current plan" : isPaid ? "Upgrade" : "Free trial"}
      </Button>
    </div>
  );
}
