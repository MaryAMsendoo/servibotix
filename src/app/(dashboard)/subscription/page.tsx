"use client";

import { useState, useEffect, useCallback } from "react";
import { CreditCard, Check, Zap } from "lucide-react";
import { Plan, Subscription } from "../../../lib/types";
import { getPlans } from "../../../lib/api/plans";
import { getMySubscription, initiateSubscription } from "../../../lib/api/subscriptions";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your plan and billing</p>
      </div>

      {/* Current plan summary */}
      {subscription && (
        <Card padding="md" className="border-brand-200 bg-brand-50">
          <CardHeader className="mb-3">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-brand-700" />
              <CardTitle>Current Plan</CardTitle>
            </div>
            <Badge variant={subscription.is_active ? "success" : "danger"} dot>
              {subscription.is_active ? "Active" : "Expired"}
            </Badge>
          </CardHeader>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-500">Plan</p>
              <p className="font-semibold text-gray-900">{subscription.plan?.name ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Expires</p>
              <p className="font-semibold text-gray-900">
                {subscription.expires_at ? formatDate(subscription.expires_at) : "No expiry"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Sales today</p>
              <p className="font-semibold text-gray-900">
                {subscription.usage?.daily_sales ?? 0}
                {subscription.limits?.sales_per_day ? ` / ${subscription.limits.sales_per_day}` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Bot replies today</p>
              <p className="font-semibold text-gray-900">
                {subscription.usage?.daily_bot_replies ?? 0}
                {subscription.limits?.bot_replies_per_day ? ` / ${subscription.limits.bot_replies_per_day}` : ""}
              </p>
            </div>
          </div>
          {/* Usage bars */}
          {subscription.limits?.sales_per_day && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Daily sales usage</span>
                <span>{Math.min(100, Math.round(((subscription.usage?.daily_sales ?? 0) / subscription.limits.sales_per_day) * 100))}%</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, ((subscription.usage?.daily_sales ?? 0) / subscription.limits.sales_per_day) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Plan cards */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.filter((p) => p.is_active).map((plan) => {
            const isCurrent = plan.slug === currentPlanSlug;
            return (
              <PlanCard
                key={plan._id}
                plan={plan}
                isCurrent={isCurrent}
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
  onUpgrade,
  upgrading,
}: {
  plan: Plan;
  isCurrent: boolean;
  onUpgrade: (p: Plan) => void;
  upgrading: boolean;
}) {
  const isPaid = !!plan.price_monthly_usd;
  const isUltimate = plan.slug === "ultimate";

  return (
    <Card
      padding="md"
      className={`flex flex-col gap-4 relative ${isCurrent ? "border-brand-600 ring-1 ring-brand-400" : ""}`}
    >
      {isCurrent && (
        <span className="absolute top-3 right-3">
          <Badge variant="brand">Current plan</Badge>
        </span>
      )}

      <div>
        <div className="flex items-center gap-2 mb-1">
          {isUltimate && <Zap size={16} className="text-amber-500" />}
          <h3 className="font-bold text-gray-900 text-lg">{plan.name}</h3>
        </div>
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
    </Card>
  );
}
