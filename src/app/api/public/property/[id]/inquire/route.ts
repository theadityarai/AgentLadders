import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent } from '@/lib/history';
import { cleanStr, safeJson } from '@/lib/api-auth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`property_inquire_${ip}`, { limit: 12, windowMs: 10 * 60 * 1000 });
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Too many inquiries from this network. Please try again in ${limitCheck.resetSeconds}s.` },
        { status: 429 }
      );
    }

    const { id } = await params;
    const { data, errorResponse } = await safeJson(req);
    if (errorResponse) return errorResponse;

    const db = await getDb();

    const prop = db.properties.find(p => p.publicToken === id || (!p.publicToken && p.id === id));
    if (!prop) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    if (prop.privacyMode === 'Private' || (prop as any).isPublic === false) {
      return NextResponse.json({ error: 'This property listing is currently private.' }, { status: 403 });
    }

    const name = cleanStr(data.name, 100);
    const email = cleanStr(data.email, 100);
    const phone = cleanStr(data.phone, 30);
    const note = cleanStr(data.note, 1000);
    const timeSlot = cleanStr(data.timeSlot, 50);
    const date = cleanStr(data.date, 50);

    if (!name && !phone) {
      return NextResponse.json({ error: 'Name or phone number is required.' }, { status: 400 });
    }

    const isVisitBooking = Boolean(date && timeSlot);
    const now = new Date().toISOString();
    let newVisitId: string | undefined;

    if (isVisitBooking) {
      const newVisit = {
        id: generateSecureId('vis_'),
        agencyId: prop.agencyId,
        property: prop.title,
        client: name || 'Prospective Buyer',
        clientPhone: phone || '',
        clientEmail: email || '',
        date: date || now.split('T')[0],
        timeSlot: timeSlot || 'Morning (10 AM - 1 PM)',
        accompaniedBy: prop.agentName || 'Agency Advisor',
        status: 'Scheduled',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        priority: 'Urgent / Hot',
        notes: note ? `Self-booked site visit via public listing. Note: ${note}` : 'Self-booked site visit via public listing page.',
        createdAt: now,
      };

      if (!db.siteVisits) db.siteVisits = [];
      db.siteVisits.unshift(newVisit);
      newVisitId = newVisit.id;
      appendHistoryEvent(db, {
        agencyId: prop.agencyId,
        entityType: 'SiteVisit',
        entityId: newVisit.id,
        entityTitle: `${newVisit.client} — ${prop.title}`,
        action: 'CREATED',
        title: 'Self-booked via public listing',
        description: `${newVisit.client} booked tour for ${newVisit.date} (${newVisit.timeSlot})`,
        actorName: newVisit.client,
        source: 'Public Link',
      });
    }

    if (!db.leads) db.leads = [];
    const digits = phone.replace(/\D/g, '');
    const normalizedLast10 = digits.length >= 10 ? digits.slice(-10) : '';
    const existingLead = normalizedLast10
      ? db.leads.find(
          l =>
            l.agencyId === prop.agencyId &&
            l.phone &&
            l.phone.replace(/\D/g, '').slice(-10) === normalizedLast10
        )
      : null;

    if (!existingLead && name) {
      const newLead = {
        id: generateSecureId('lead_'),
        agencyId: prop.agencyId,
        name,
        email: email || '',
        phone: phone || '',
        status: isVisitBooking ? 'Site Visit Scheduled' : 'New Inbound',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        urgency: 'Immediate (Hot Buyer)',
        leadPurpose: (prop.purpose === 'For Rent' ? 'Rent' : 'Buy') as 'Buy' | 'Rent',
        propertyTypeNeeded: prop.type || 'Apartment',
        bhkNeeded: prop.bhk ? [prop.bhk] : ['2 BHK'],
        budgetMax: prop.price || undefined,
        city: prop.city || '',
        preferredLocalities: prop.locality || '',
        requirement: `Direct Interest in ${prop.title}`,
        notes: note
          ? `Self-interested buyer from public listing. Note: ${note}`
          : `Self-interested buyer from public listing for "${prop.title}".`,
        createdAt: now,
      };
      db.leads.unshift(newLead);
      appendHistoryEvent(db, {
        agencyId: prop.agencyId,
        entityType: 'Lead',
        entityId: newLead.id,
        entityTitle: newLead.name,
        action: 'CREATED',
        title: 'Self-registered from public showcase',
        description: `Interested in "${prop.title}"${note ? ` — "${note}"` : ''}`,
        actorName: newLead.name,
        source: 'Public Link',
      });
    } else if (existingLead) {
      // Do not overwrite existing CRM lead status; append note and history cleanly
      existingLead.notes = `${existingLead.notes ? existingLead.notes + ' | ' : ''}Public listing interest in ${prop.title}${note ? `: ${note}` : ''}`;
      appendHistoryEvent(db, {
        agencyId: prop.agencyId,
        entityType: 'Lead',
        entityId: existingLead.id,
        entityTitle: existingLead.name,
        action: 'NOTE_ADDED',
        title: isVisitBooking ? 'Self-booked tour on public listing' : 'Expressed interest via public link',
        description: `Property: "${prop.title}"${note ? ` — "${note}"` : ''}`,
        actorName: name || existingLead.name,
        source: 'Public Link',
      });
    }

    appendHistoryEvent(db, {
      agencyId: prop.agencyId,
      entityType: 'Property',
      entityId: prop.id,
      entityTitle: prop.title,
      action: 'NOTE_ADDED',
      title: isVisitBooking ? `Tour requested by ${name || 'Buyer'}` : `Buyer inquiry from ${name || 'Buyer'}`,
      description: `Contact: ${phone || 'N/A'}${note ? ` • "${note}"` : ''}`,
      actorName: name || 'Public Buyer',
      source: 'Public Link',
    });

    if (!db.clients) db.clients = [];
    const existingClient = normalizedLast10
      ? db.clients.find(
          c =>
            c.agencyId === prop.agencyId &&
            c.phone &&
            c.phone.replace(/\D/g, '').slice(-10) === normalizedLast10
        )
      : null;

    if (!existingClient && name) {
      const newClient = {
        id: generateSecureId('cli_'),
        agencyId: prop.agencyId,
        name,
        email: email || '',
        phone: phone || '',
        type: 'Direct Buyer (Self-Created)',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        requirement: `Interested in ${prop.title}`,
        budget: prop.price ? `₹${prop.price.toLocaleString('en-IN')}` : undefined,
        preferredLocation: prop.locality || prop.city,
        notes: note ? `Marked direct interest via public listing: ${note}` : 'Marked direct interest via public listing showcase page.',
        createdAt: now,
      };
      db.clients.unshift(newClient as any);
    }

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: prop.agencyId,
      userId: '',
      title: isVisitBooking ? 'New Self-Booked Site Visit' : 'New Direct Inquiry',
      message: `${name || 'A buyer'} expressed interest in "${prop.title}". Phone: ${phone || 'N/A'}`,
      type: 'info',
      read: false,
      createdAt: now,
    });

    await saveDb(db);

    return NextResponse.json({
      success: true,
      visitId: newVisitId,
      message: isVisitBooking ? 'Site visit request registered!' : 'Property marked as interested!',
    });
  } catch (err) {
    console.error('Error in public property inquire API:', err);
    return NextResponse.json({ error: 'Failed to process inquiry.' }, { status: 500 });
  }
}
