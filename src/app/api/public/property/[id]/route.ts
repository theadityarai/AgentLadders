import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const limitCheck = checkRateLimit(`public_prop_${ip}`, { limit: 120, windowMs: 60 * 1000 });
  if (!limitCheck.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { id } = await params;
  const db = await getDb();

  // Match publicToken (or fallback to id only when property has not yet rotated to a token)
  const prop = db.properties.find(p => p.publicToken === id || (!p.publicToken && p.id === id));
  if (!prop) {
    return NextResponse.json({ error: 'Property not found' }, { status: 404 });
  }

  if (prop.privacyMode === 'Private' || (prop as any).isPublic === false) {
    return NextResponse.json({ error: 'This property listing is currently private.' }, { status: 403 });
  }

  const agency = db.agencies.find(a => a.id === prop.agencyId);
  const isRestricted = prop.privacyMode === 'Restricted';

  // Strictly expose ONLY buyer-safe fields — never ownerName, ownerPhone, ownerEmail, sellerPhone, keyLocationNotes, reservePrice
  const publicData = {
    id: prop.id,
    title: prop.title,
    type: prop.type,
    location: prop.location,
    price: isRestricted ? null : prop.price,
    status: prop.status,
    bedrooms: prop.bedrooms || 0,
    bathrooms: prop.bathrooms || 0,
    areaSqFt: prop.areaSqFt || 0,
    carpetAreaSqFt: prop.carpetAreaSqFt || (prop.areaSqFt ? Math.round(Number(prop.areaSqFt) * 0.8) : 0),
    furnishing: prop.furnishing || 'Semi-Furnished',
    parking: prop.parking !== undefined ? prop.parking : 1,
    purpose: prop.purpose || prop.listingType || 'For Sale',
    listingType: prop.listingType || prop.purpose || 'For Sale',
    description: prop.description || '',
    images: prop.images && prop.images.length > 0 ? prop.images : [],
    media:
      prop.media ||
      (prop.images
        ? prop.images.map((img: string, i: number) => ({
            id: 'm_' + i,
            url: img,
            tag: i === 0 ? 'Exterior / Facade' : 'Property Photo',
            isCover: i === 0,
          }))
        : []),
    videos: prop.videos || [],
    videoTourUrl: prop.videoTourUrl || '',
    virtualTourUrl: prop.virtualTourUrl || '',
    features: prop.features && prop.features.length > 0 ? prop.features : [],
    publicToken: prop.publicToken || prop.id,
    privacyMode: prop.privacyMode || 'Public',
    viewsCount: prop.viewsCount || 0,
    agencyName: agency?.name || 'Real Estate Advisory',
    agencyCountry: agency?.country || 'India',
    agentName: prop.agentName || agency?.ownerName || agency?.name || 'Property Advisor',
    agentPhone: prop.agentPhone || agency?.whatsapp || agency?.phone || '',
    agentWhatsApp: agency?.whatsapp || agency?.phone || prop.agentPhone || '',
    agentEmail: prop.agentEmail || agency?.ownerEmail || '',
    bhk: prop.bhk || (prop.bedrooms ? `${prop.bedrooms} BHK` : ''),
    reraId: prop.reraId || prop.reraRegistrationNo || '',
    facing: prop.facing || '',
    possessionStatus: prop.possessionStatus || '',
    floorInfo: (prop as any).floorInfo || '',
    securityDeposit: isRestricted ? undefined : ((prop as any).securityDeposit || undefined),
    mapsUrl: typeof (prop as any).mapsUrl === 'string' && /^https?:\/\//i.test((prop as any).mapsUrl) ? (prop as any).mapsUrl : '',
    city: prop.city || '',
    locality: prop.locality || '',
  };

  return NextResponse.json({ property: publicData });
}
