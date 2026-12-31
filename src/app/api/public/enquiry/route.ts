import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent } from '@/lib/history';
import { cleanStr, safeJson } from '@/lib/api-auth';
import { formatINR } from '@/lib/formatters';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`public_enquiry_${ip}`, { limit: 10, windowMs: 10 * 60 * 1000 });
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Too many inquiries submitted. Please try again in ${limitCheck.resetSeconds}s.` },
        { status: 429 }
      );
    }

    const { data, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const propertyId = cleanStr(data.propertyId, 120);
    const cleanName = cleanStr(data.name, 100);
    const cleanEmail = cleanStr(data.email, 100);
    const cleanPhone = cleanStr(data.phone, 30);
    const cleanMessage = cleanStr(data.message, 1000);
    const cleanPreferredDate = cleanStr(data.preferredDate, 50);

    if (!propertyId) {
      return NextResponse.json({ error: 'A valid property reference is required.' }, { status: 400 });
    }

    if (!cleanName || (!cleanEmail && !cleanPhone)) {
      return NextResponse.json({ error: 'Name and either email or phone number are required.' }, { status: 400 });
    }

    const db = await getDb();
    const prop = db.properties.find(p => p.publicToken === propertyId || (!p.publicToken && p.id === propertyId));
    if (!prop) {
      return NextResponse.json({ error: 'Property not found.' }, { status: 404 });
    }

    if (prop.privacyMode === 'Private') {
      return NextResponse.json({ error: 'Inquiries are closed for this private listing.' }, { status: 403 });
    }

    const agency = (db.agencies || []).find(a => a.id === prop.agencyId);
    const advisorFallback = prop.agentName || agency?.ownerName || agency?.name || 'Assigned Advisor';
    const agencyId = prop.agencyId;
    const now = new Date().toISOString();

    const newLeadId = generateSecureId('lead_');
    const newLead = {
      id: newLeadId,
      agencyId,
      name: cleanName,
      email: cleanEmail || '',
      phone: cleanPhone || 'Unspecified',
      status: 'New Inbound',
      source: 'Public Property Page',
      leadType: 'Buyer',
      requirement: `${prop.title}${prop.location ? ` (${prop.location})` : ''}`,
      budget: prop.price ? formatINR(prop.price) : undefined,
      priority: 'High',
      assignedTo: advisorFallback,
      notes: cleanMessage ? `Client Message: "${cleanMessage}"` : 'Inquiry submitted via public property webpage.',
      createdAt: now,
    };

    db.leads = db.leads || [];
    db.leads.unshift(newLead);
    appendHistoryEvent(db, {
      agencyId,
      entityType: 'Lead',
      entityId: newLead.id,
      entityTitle: newLead.name,
      action: 'CREATED',
      title: 'Public inquiry submitted',
      description: `Inquired about "${prop.title}"`,
      actorName: cleanName,
      source: 'Public Link',
    });

    appendHistoryEvent(db, {
      agencyId,
      entityType: 'Property',
      entityId: prop.id,
      entityTitle: prop.title,
      action: 'NOTE_ADDED',
      title: `Public inquiry from ${cleanName}`,
      description: cleanMessage || `Requested details${cleanPreferredDate ? ` & tour on ${cleanPreferredDate}` : ''}`,
      actorName: cleanName,
      source: 'Public Link',
    });

    if (cleanPreferredDate) {
      const visitId = generateSecureId('vis_');
      db.siteVisits = db.siteVisits || [];
      db.siteVisits.unshift({
        id: visitId,
        agencyId,
        property: prop.title,
        propertyId: prop.id,
        client: cleanName,
        date: cleanPreferredDate,
        timeSlot: '11:00 AM',
        accompaniedBy: advisorFallback,
        status: 'Scheduled',
        notes: `Online tour booking from public webpage. Phone: ${cleanPhone || 'N/A'}. Notes: ${cleanMessage || 'None'}.`,
        createdAt: now,
      });
      appendHistoryEvent(db, {
        agencyId,
        entityType: 'SiteVisit',
        entityId: visitId,
        entityTitle: `${cleanName} — ${prop.title}`,
        action: 'CREATED',
        title: 'Online tour scheduled via public page',
        description: `Preferred date: ${cleanPreferredDate} at 11:00 AM`,
        actorName: cleanName,
        source: 'Public Link',
      });
    }

    db.activities = db.activities || [];
    db.activities.unshift({
      id: generateSecureId('act_'),
      agencyId,
      actor: 'Public Client',
      type: cleanPreferredDate ? 'Site Visit' : 'WhatsApp',
      relatedEntity: 'Lead',
      relatedId: newLeadId,
      summary: `Inquiry received from ${cleanName} for ${prop.title}`,
      details: `Client email: ${cleanEmail || 'N/A'}, phone: ${cleanPhone || 'N/A'}.${cleanPreferredDate ? ` Requested tour on ${cleanPreferredDate}.` : ''}`,
      createdAt: now,
    });

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId,
      userId: 'all',
      title: 'New Property Inquiry Received',
      message: `${cleanName} submitted an inquiry for "${prop.title}".`,
      type: 'lead',
      read: false,
      createdAt: now,
    });

    await saveDb(db);

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your showing request has been received. Our advisor will contact you shortly.',
    });
  } catch (err) {
    console.error('Error in public enquiry API:', err);
    return NextResponse.json({ error: 'Failed to process inquiry.' }, { status: 500 });
  }
}
