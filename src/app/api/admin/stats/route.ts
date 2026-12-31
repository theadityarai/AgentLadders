import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-auth';

export async function GET() {
  const { ctx, errorResponse } = await requireAuth({ superAdmin: true });
  if (errorResponse) return errorResponse;

  const db = ctx.db;
  const agencies = db.agencies || [];
  const users = db.users || [];
  const properties = db.properties || [];
  const deals = db.deals || [];
  const leads = db.leads || [];

  const planPrices: Record<string, number> = {
    Enterprise: 599,
    Professional: 249,
    Starter: 99,
    Free: 0,
  };

  let mrr = 0;
  const planCounts: Record<string, number> = {
    Enterprise: 0,
    Professional: 0,
    Starter: 0,
    Free: 0,
  };

  agencies.forEach((ag: any) => {
    const plan = ag.plan || 'Professional';
    if (ag.status !== 'Suspended' && ag.status !== 'Inactive') {
      mrr += planPrices[plan] || 99;
    }
    planCounts[plan] = (planCounts[plan] || 0) + 1;
  });

  const closedDeals = deals.filter((d: any) => d.stage === 'Closed Won');
  const totalGmv = closedDeals.reduce((sum: number, d: any) => sum + (Number(d.amount ?? d.dealValue) || 0), 0);

  const statsPayload = {
    totalAgencies: agencies.length,
    activeAgencies: agencies.filter((a: any) => a.status === 'Active' || !a.status).length,
    inactiveAgencies: agencies.filter((a: any) => a.status === 'Inactive').length,
    suspendedAgencies: agencies.filter((a: any) => a.status === 'Suspended').length,
    trialAgencies: agencies.filter((a: any) => a.status === 'Trial').length,
    totalUsers: users.length,
    totalProperties: properties.length,
    totalDeals: deals.length,
    totalLeads: leads.length,
    totalGmv,
    mrr,
    planCounts,
  };

  return NextResponse.json({
    ...statsPayload,
    stats: statsPayload,
  });
}
