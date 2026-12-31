import { NextResponse } from 'next/server';
import { saveDb, generateDummyDataForAgency, archiveDeletedRecord } from '@/lib/db';
import { sanitizeString, generateSecureId } from '@/lib/sanitize';
import { formatINR } from '@/lib/formatters';
import { trackEntityCreate, trackEntityUpdate } from '@/lib/history';
import { cleanStr, requireAuth, safeJson, sanitizeMediaUrl, sanitizeStringArray } from '@/lib/api-auth';

function cleanMediaArray(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m: any, i: number) => {
      if (!m || typeof m !== 'object') return null;
      const safeUrl = sanitizeMediaUrl(m.url);
      if (!safeUrl) return null;
      return {
        id: cleanStr(m.id, 60) || generateSecureId('m_'),
        url: safeUrl,
        tag: cleanStr(m.tag, 60) || (i === 0 ? 'Exterior / Facade' : 'Property Photo'),
        caption: m.caption ? cleanStr(m.caption, 200) : undefined,
        isCover: Boolean(m.isCover ?? i === 0),
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .slice(0, 30);
}

function cleanVideoArray(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v: any) => {
      if (!v || typeof v !== 'object') return null;
      const safeUrl = sanitizeMediaUrl(v.url, false);
      if (!safeUrl) return null;
      return {
        id: cleanStr(v.id, 60) || generateSecureId('vid_'),
        url: safeUrl,
        title: v.title ? cleanStr(v.title, 120) : undefined,
        type: v.type === '360_tour' ? '360_tour' : 'video',
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .slice(0, 10);
}

export async function GET() {
  const { ctx, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if ((ctx.db.properties || []).filter(p => p.agencyId === ctx.agencyId).length === 0) {
    generateDummyDataForAgency(ctx.agencyId, ctx.db);
  }

  const agencyProperties = (ctx.db.properties || []).filter(p => p.agencyId === ctx.agencyId);
  let dbUpdated = false;
  agencyProperties.forEach(p => {
    if (!p.publicToken) {
      p.publicToken = generateSecureId('tok_', 12);
      dbUpdated = true;
    }
  });
  if (dbUpdated) {
    await saveDb(ctx.db);
  }

  return NextResponse.json({ properties: agencyProperties });
}

export async function POST(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const cleanTitle = cleanStr(data.title, 200);
  if (!cleanTitle) {
    return NextResponse.json({ error: 'Property title / project name is required.' }, { status: 400 });
  }
  const parsedPrice = parseFloat(String(data.price ?? ''));
  if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
    return NextResponse.json({ error: 'Valid property price greater than ₹0 is required.' }, { status: 400 });
  }
  const cleanStatus = cleanStr(data.status, 50);
  if (!cleanStatus) {
    return NextResponse.json({ error: 'Property listing status is required.' }, { status: 400 });
  }

  const sanitizedMedia = cleanMediaArray(data.media);
  const sanitizedImages = Array.isArray(data.images)
    ? data.images.map((u: unknown) => sanitizeMediaUrl(u)).filter(Boolean).slice(0, 30)
    : [];

  const finalMedia =
    sanitizedMedia.length > 0
      ? sanitizedMedia
      : sanitizedImages.map((img: string, i: number) => ({
          id: generateSecureId('m_'),
          url: img,
          tag: i === 0 ? 'Exterior / Facade' : i === 1 ? 'Hall / Living Area' : 'Property Photo',
          isCover: i === 0,
        }));

  const finalImages =
    finalMedia.length > 0
      ? finalMedia.map(m => m.url)
      : ['/images/property_hero.jpg'];

  const areaNum = Math.max(0, parseInt(String(data.areaSqFt ?? ''), 10) || 1800);
  const carpetNum = Math.max(
    0,
    parseInt(String(data.carpetAreaSqFt ?? ''), 10) || Math.round(areaNum * 0.8)
  );

  const propId = generateSecureId('prop_');
  const newProperty = {
    id: propId,
    publicToken: generateSecureId('tok_', 12),
    privacyMode: (['Public', 'Restricted', 'Private'].includes(cleanStr(data.privacyMode, 30))
      ? cleanStr(data.privacyMode, 30)
      : 'Public') as 'Public' | 'Restricted' | 'Private',
    agencyId: ctx.agencyId,
    title: cleanTitle,
    type: cleanStr(data.type, 100) || 'Apartment',
    purpose: cleanStr(data.purpose || data.listingType, 50) || 'For Sale',
    listingType: cleanStr(data.listingType || data.purpose, 50) || 'For Sale',
    location: cleanStr(data.location, 200) || 'City Center',
    city: cleanStr(data.city, 100),
    locality: cleanStr(data.locality, 150),
    bhk: cleanStr(data.bhk, 40),
    price: parsedPrice,
    status: cleanStatus,
    bedrooms: Math.max(0, parseInt(String(data.bedrooms ?? ''), 10) || 3),
    bathrooms: Math.max(0, parseInt(String(data.bathrooms ?? ''), 10) || 2),
    areaSqFt: areaNum,
    carpetAreaSqFt: carpetNum,
    furnishing: cleanStr(data.furnishing, 100) || 'Semi-Furnished',
    parking: cleanStr(data.parking !== undefined ? String(data.parking) : '1 Covered Car Park', 100),
    vastuFacing: cleanStr(data.vastuFacing || data.facing, 100) || 'East Facing (Vastu Compliant)',
    possessionStatus: cleanStr(data.possessionStatus, 100) || 'Ready to Move (OC Received)',
    reraId: cleanStr(data.reraId || data.reraRegistrationNo, 100),
    amenities: sanitizeStringArray(data.amenities, 30, 100).length > 0
      ? sanitizeStringArray(data.amenities, 30, 100)
      : ['24/7 Security', 'Balcony', 'Elevator'],
    features: sanitizeStringArray(data.features, 30, 100),
    sellerName: cleanStr(data.sellerName || data.ownerName, 100),
    sellerPhone: cleanStr(data.sellerPhone || data.ownerPhone, 30),
    ownerName: cleanStr(data.ownerName || data.sellerName, 100),
    ownerPhone: cleanStr(data.ownerPhone || data.sellerPhone, 30),
    ownerEmail: cleanStr(data.ownerEmail, 100),
    keyLocationNotes: cleanStr(data.keyLocationNotes, 500),
    keyHolderPhone: cleanStr(data.keyHolderPhone, 30),
    privateNotes: cleanStr(data.privateNotes, 1500),
    floorInfo: cleanStr(data.floorInfo, 60),
    securityDeposit: data.securityDeposit !== undefined && data.securityDeposit !== '' ? Math.max(0, Number(data.securityDeposit) || 0) : undefined,
    leaseExpiry: cleanStr(data.leaseExpiry, 40),
    mapsUrl: sanitizeMediaUrl(data.mapsUrl, false),
    coBrokerName: cleanStr(data.coBrokerName, 100),
    coBrokerSplitPct: data.coBrokerSplitPct !== undefined && data.coBrokerSplitPct !== '' ? Math.min(100, Math.max(0, Number(data.coBrokerSplitPct) || 0)) : undefined,
    description: cleanStr(data.description, 2000),
    agentName: cleanStr(data.agentName, 100) || ctx.user.name || '',
    agentPhone: cleanStr(data.agentPhone, 30),
    media: finalMedia,
    images: finalImages,
    videos: cleanVideoArray(data.videos),
    videoTourUrl: sanitizeMediaUrl(data.videoTourUrl, false),
    virtualTourUrl: sanitizeMediaUrl(data.virtualTourUrl, false),
    createdAt: new Date().toISOString(),
  };

  if (!ctx.db.properties) ctx.db.properties = [];
  ctx.db.properties.push(newProperty as any);
  trackEntityCreate(
    ctx.db,
    ctx.user,
    'Property',
    newProperty.id,
    newProperty.title,
    `Listed ${newProperty.type} in ${newProperty.location} (${formatINR(newProperty.price)})`
  );
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, property: newProperty });
}

export async function PUT(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  if (typeof data.id !== 'string' || !data.id) {
    return NextResponse.json({ error: 'Missing property id' }, { status: 400 });
  }

  if (!ctx.db.properties) ctx.db.properties = [];
  const index = ctx.db.properties.findIndex(p => p.id === data.id && p.agencyId === ctx.agencyId);
  if (index === -1) return NextResponse.json({ error: 'Property not found' }, { status: 404 });

  const existing = ctx.db.properties[index] as any;
  const beforeProp = { ...existing };

  const sanitizedMedia = data.media !== undefined ? cleanMediaArray(data.media) : existing.media;
  const sanitizedImages =
    data.images !== undefined
      ? (Array.isArray(data.images) ? data.images.map((u: unknown) => sanitizeMediaUrl(u)).filter(Boolean).slice(0, 30) : existing.images)
      : data.media !== undefined
      ? sanitizedMedia.map((m: any) => m.url)
      : existing.images;

  const updatedProperty = {
    ...existing,
    id: existing.id,
    agencyId: existing.agencyId,
    publicToken: existing.publicToken || generateSecureId('tok_', 12),
    title: data.title !== undefined ? cleanStr(data.title, 200) || existing.title : existing.title,
    type: data.type !== undefined ? cleanStr(data.type, 100) : existing.type,
    purpose: data.purpose !== undefined ? cleanStr(data.purpose, 50) : existing.purpose,
    listingType: data.listingType !== undefined ? cleanStr(data.listingType, 50) : existing.listingType,
    location: data.location !== undefined ? cleanStr(data.location, 200) : existing.location,
    city: data.city !== undefined ? cleanStr(data.city, 100) : existing.city,
    locality: data.locality !== undefined ? cleanStr(data.locality, 150) : existing.locality,
    bhk: data.bhk !== undefined ? cleanStr(data.bhk, 40) : existing.bhk,
    status: data.status !== undefined ? cleanStr(data.status, 50) : existing.status,
    privacyMode: data.privacyMode !== undefined && ['Public', 'Restricted', 'Private'].includes(String(data.privacyMode))
      ? data.privacyMode
      : existing.privacyMode,
    furnishing: data.furnishing !== undefined ? cleanStr(data.furnishing, 100) : existing.furnishing,
    parking: data.parking !== undefined ? cleanStr(String(data.parking), 100) : existing.parking,
    vastuFacing: data.vastuFacing !== undefined ? cleanStr(data.vastuFacing, 100) : existing.vastuFacing,
    possessionStatus: data.possessionStatus !== undefined ? cleanStr(data.possessionStatus, 100) : existing.possessionStatus,
    reraId: data.reraId !== undefined ? cleanStr(data.reraId, 100) : existing.reraId,
    amenities: data.amenities !== undefined ? sanitizeStringArray(data.amenities, 30, 100) : existing.amenities,
    features: data.features !== undefined ? sanitizeStringArray(data.features, 30, 100) : existing.features,
    sellerName: data.sellerName !== undefined ? cleanStr(data.sellerName, 100) : existing.sellerName,
    sellerPhone: data.sellerPhone !== undefined ? cleanStr(data.sellerPhone, 30) : existing.sellerPhone,
    ownerName: data.ownerName !== undefined ? cleanStr(data.ownerName, 100) : existing.ownerName,
    ownerPhone: data.ownerPhone !== undefined ? cleanStr(data.ownerPhone, 30) : existing.ownerPhone,
    ownerEmail: data.ownerEmail !== undefined ? cleanStr(data.ownerEmail, 100) : existing.ownerEmail,
    keyLocationNotes: data.keyLocationNotes !== undefined ? cleanStr(data.keyLocationNotes, 500) : existing.keyLocationNotes,
    keyHolderPhone: data.keyHolderPhone !== undefined ? cleanStr(data.keyHolderPhone, 30) : existing.keyHolderPhone,
    privateNotes: data.privateNotes !== undefined ? cleanStr(data.privateNotes, 1500) : existing.privateNotes,
    floorInfo: data.floorInfo !== undefined ? cleanStr(data.floorInfo, 60) : existing.floorInfo,
    securityDeposit: data.securityDeposit !== undefined ? (data.securityDeposit === '' ? undefined : Math.max(0, Number(data.securityDeposit) || 0)) : existing.securityDeposit,
    leaseExpiry: data.leaseExpiry !== undefined ? cleanStr(data.leaseExpiry, 40) : existing.leaseExpiry,
    mapsUrl: data.mapsUrl !== undefined ? sanitizeMediaUrl(data.mapsUrl, false) : existing.mapsUrl,
    coBrokerName: data.coBrokerName !== undefined ? cleanStr(data.coBrokerName, 100) : existing.coBrokerName,
    coBrokerSplitPct: data.coBrokerSplitPct !== undefined ? (data.coBrokerSplitPct === '' ? undefined : Math.min(100, Math.max(0, Number(data.coBrokerSplitPct) || 0))) : existing.coBrokerSplitPct,
    description: data.description !== undefined ? cleanStr(data.description, 2000) : existing.description,
    price: data.price !== undefined ? Math.max(0, parseFloat(String(data.price)) || 0) : existing.price,
    bedrooms: data.bedrooms !== undefined ? Math.max(0, parseInt(String(data.bedrooms), 10) || 0) : existing.bedrooms,
    bathrooms: data.bathrooms !== undefined ? Math.max(0, parseInt(String(data.bathrooms), 10) || 0) : existing.bathrooms,
    areaSqFt: data.areaSqFt !== undefined ? Math.max(0, parseInt(String(data.areaSqFt), 10) || 0) : existing.areaSqFt,
    carpetAreaSqFt: data.carpetAreaSqFt !== undefined ? Math.max(0, parseInt(String(data.carpetAreaSqFt), 10) || 0) : existing.carpetAreaSqFt,
    media: sanitizedMedia,
    images: sanitizedImages,
    videos: data.videos !== undefined ? cleanVideoArray(data.videos) : existing.videos,
    videoTourUrl: data.videoTourUrl !== undefined ? sanitizeMediaUrl(data.videoTourUrl, false) : existing.videoTourUrl,
    virtualTourUrl: data.virtualTourUrl !== undefined ? sanitizeMediaUrl(data.virtualTourUrl, false) : existing.virtualTourUrl,
    updatedAt: new Date().toISOString(),
  };

  ctx.db.properties[index] = updatedProperty;
  trackEntityUpdate(ctx.db, ctx.user, 'Property', updatedProperty.id, updatedProperty.title, beforeProp, updatedProperty);
  await saveDb(ctx.db);

  return NextResponse.json({ success: true, property: updatedProperty });
}

export async function DELETE(req: Request) {
  const { ctx, errorResponse } = await requireAuth({ mutate: true });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing property id' }, { status: 400 });

  if (ctx.db.properties) {
    const deleted = ctx.db.properties.find(p => p.id === id && p.agencyId === ctx.agencyId);
    if (deleted) {
      ctx.db.properties = ctx.db.properties.filter(p => !(p.id === id && p.agencyId === ctx.agencyId));
      archiveDeletedRecord(ctx.db, {
        agencyId: ctx.agencyId,
        userId: ctx.user.id,
        userName: ctx.user.name,
        entityType: 'Property',
        originalId: deleted.id,
        name: deleted.title,
        record: deleted,
      });
      await saveDb(ctx.db);
    }
  }

  return NextResponse.json({ success: true });
}
