import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sanitizeString, generateSecureId } from '@/lib/sanitize';
import { appendHistoryEvent } from '@/lib/history';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`property_inquire_${ip}`, { limit: 12, windowMs: 10 * 60 * 1000 });
    if (!limitCheck.allowed) {
      return NextResponse.json({
        error: `Too many inquiries from this network. Please try again in ${limitCheck.resetSeconds}s.`
      }, { status: 429 });
    }

    const { id } = await params;
    let data: any;
    try {
      data = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request payload' }, { status: 400 });
    }

    if (!data || typeof data !== 'object') {
      return NextResponse.json({ error: 'Request body must be an object' }, { status: 400 });
    }

    const db = await getDb();

    // Find property
    const prop = db.properties.find(p => p.id === id || p.publicToken === id);
    if (!prop) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    data.name = sanitizeString(data.name || '', 100);
    data.email = sanitizeString(data.email || '', 100);
    data.phone = sanitizeString(data.phone || '', 30);
    data.note = sanitizeString(data.note || '', 1000);
    data.timeSlot = sanitizeString(data.timeSlot || '', 50);
    data.date = sanitizeString(data.date || '', 50);

    const isVisitBooking = !!(data.date && data.timeSlot);
    const now = new Date().toISOString();
    let newVisitId: string | undefined = undefined;

    // 1. Create a Site Visit if appointment date was requested
    if (isVisitBooking) {
      const newVisit = {
        id: generateSecureId('vis_'),
        agencyId: prop.agencyId,
        property: prop.title,
        client: data.name || 'Anonymous Client',
        clientPhone: data.phone || '',
        clientEmail: data.email || '',
        date: data.date || now.split('T')[0],
        timeSlot: data.timeSlot || 'Morning (10 AM - 1 PM)',
        accompaniedBy: prop.agentName || 'Agency Agent',
        status: 'Scheduled',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        priority: 'Urgent / Hot',
        notes: data.note ? `Self-booked site visit via public listing. Note: ${data.note}` : 'Self-booked site visit via public listing page.',
        createdAt: now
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

    // 2. Create / Update Lead with explicit Self-Created tag
    if (!db.leads) db.leads = [];
    const cleanPhone = (data.phone || '').replace(/\D/g, '');
    const existingLead = cleanPhone ? db.leads.find(l => l.agencyId === prop.agencyId && l.phone && l.phone.replace(/\D/g, '') === cleanPhone) : null;

    if (!existingLead && data.name) {
      const newLead = {
        id: generateSecureId('lead_'),
        agencyId: prop.agencyId,
        name: data.name,
        email: data.email || '',
        phone: data.phone || '',
        status: isVisitBooking ? 'Site Visit Scheduled' : 'New Inbound',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        urgency: 'Immediate (Hot Buyer)',
        leadPurpose: (prop.purpose === 'For Rent' ? 'Rent' : 'Buy') as 'Buy' | 'Rent',
        propertyTypeNeeded: prop.type || 'Apartment',
        bhkNeeded: prop.bhk ? [prop.bhk] : ['2 BHK'],
        budgetMax: prop.price || undefined,
        city: prop.city || 'Mumbai',
        preferredLocalities: prop.locality || '',
        requirement: `Direct Interest in ${prop.title} (${prop.bhk || ''} ${prop.type || ''})`,
        notes: data.note 
          ? `Self-interested buyer from public listing. Note: ${data.note}` 
          : `Self-interested buyer from public listing for "${prop.title}".`,
        createdAt: now
      };
      db.leads.unshift(newLead);
      appendHistoryEvent(db, {
        agencyId: prop.agencyId,
        entityType: 'Lead',
        entityId: newLead.id,
        entityTitle: newLead.name,
        action: 'CREATED',
        title: 'Self-registered from public showcase',
        description: `Interested in "${prop.title}"${data.note ? ` — "${data.note}"` : ''}`,
        actorName: newLead.name,
        source: 'Public Link',
      });
    } else if (existingLead) {
      existingLead.isSelfCreated = true;
      existingLead.selfCreatedTag = 'Created by User (Self-Interest)';
      if (isVisitBooking) existingLead.status = 'Site Visit Scheduled';
      existingLead.notes = `${existingLead.notes ? existingLead.notes + ' | ' : ''}Expressed direct interest in ${prop.title}${data.note ? `: ${data.note}` : ''}`;
      appendHistoryEvent(db, {
        agencyId: prop.agencyId,
        entityType: 'Lead',
        entityId: existingLead.id,
        entityTitle: existingLead.name,
        action: 'NOTE_ADDED',
        title: isVisitBooking ? 'Self-booked tour on public listing' : 'Expressed interest via public link',
        description: `Property: "${prop.title}"${data.note ? ` — "${data.note}"` : ''}`,
        actorName: existingLead.name,
        source: 'Public Link',
      });
    }

    appendHistoryEvent(db, {
      agencyId: prop.agencyId,
      entityType: 'Property',
      entityId: prop.id,
      entityTitle: prop.title,
      action: 'NOTE_ADDED',
      title: isVisitBooking ? `Tour requested by ${data.name || 'Buyer'}` : `Buyer inquiry from ${data.name || 'Buyer'}`,
      description: `Contact: ${data.phone || 'N/A'}${data.note ? ` • "${data.note}"` : ''}`,
      actorName: data.name || 'Public Buyer',
      source: 'Public Link',
    });

    // 3. Create / Update Client in db.clients
    if (!db.clients) db.clients = [];
    const existingClient = cleanPhone ? db.clients.find(c => c.agencyId === prop.agencyId && c.phone && c.phone.replace(/\D/g, '') === cleanPhone) : null;
    if (!existingClient && data.name) {
      const newClient = {
        id: generateSecureId('cli_'),
        agencyId: prop.agencyId,
        name: data.name,
        email: data.email || '',
        phone: data.phone || '',
        type: 'Direct Buyer (Self-Created)',
        source: 'Self-Created (Public Listing)',
        isSelfCreated: true,
        selfCreatedTag: 'Created by User (Self-Interest)',
        requirement: `Interested in ${prop.title} (${prop.bhk || ''} ${prop.type || ''})`,
        budget: prop.price ? `₹${prop.price.toLocaleString('en-IN')}` : undefined,
        preferredLocation: prop.locality || prop.city,
        notes: data.note ? `Marked direct interest via public listing: ${data.note}` : 'Marked direct interest via public listing showcase page.',
        createdAt: now
      };
      db.clients.unshift(newClient as any);
    }

    // 4. Send In-App Notification to Agency
    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: prop.agencyId,
      userId: '',
      title: isVisitBooking ? 'New Self-Booked Site Visit! 📅' : 'New Direct Inquiry (Self-Interested) 🎯',
      message: `${data.name || 'A buyer'} marked direct interest in "${prop.title}". Tag: [Created by user itself]. Phone: ${data.phone || 'N/A'}`,
      type: 'info',
      read: false,
      createdAt: now
    });

    await saveDb(db);

    return NextResponse.json({ 
      success: true, 
      visitId: newVisitId,
      message: isVisitBooking ? 'Site visit request registered!' : 'Property marked as interested!' 
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Failed to process inquiry: ' + errorMsg }, { status: 500 });
  }
}
