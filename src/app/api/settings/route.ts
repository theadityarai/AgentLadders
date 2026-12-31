import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { isValidPassword, isValidEmail, sanitizeString, generateRandom12Digits, generateSecureBackupCodes, generateSecureId } from '@/lib/sanitize';
import { canUpdateUserRole, canRemoveUser, canInviteUsers, getAllowedInviteRoles, canManageBilling, canManageFinancials, normalizeRole } from '@/lib/rbac';
import { cleanStr, safeJson, sanitizeMediaUrl, sanitizeStringArray } from '@/lib/api-auth';
import { 
  DEFAULT_BHK_OPTIONS, 
  DEFAULT_PROPERTY_TYPES, 
  DEFAULT_LEAD_SOURCES,
  DEFAULT_PROPERTY_SPECS,
  DEFAULT_CONSTRUCTION_STAGES,
  DEFAULT_VASTU_FACINGS,
  DEFAULT_DEAL_STAGES,
  DEFAULT_PARKING_OPTIONS,
  DEFAULT_PROPERTY_STATUSES,
  DEFAULT_LEAD_STATUSES,
  DEFAULT_SITE_VISIT_STATUSES,
  DEFAULT_TASK_STATUSES,
  DEFAULT_CLIENT_STATUSES,
  DEFAULT_INVOICE_STATUSES,
  DEFAULT_PAYMENT_STATUSES,
  DEFAULT_INVOICE_SETTINGS
} from '@/lib/formatters';
import { DEFAULT_AGENCY_STATUS_COLORS } from '@/lib/theme';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const sessionUserEmail = session.user.email?.toLowerCase().trim();
  const sessionUserId = (session.user as any).id;
  const user = db.users.find(u => (sessionUserId && u.id === sessionUserId) || (sessionUserEmail && u.email?.toLowerCase().trim() === sessionUserEmail));
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const agency = db.agencies.find(a => a.id === user.agencyId);
  const agencyUsers = db.users.filter(u => u.agencyId === user.agencyId).map(u => ({
    id: u.id, name: u.name, email: u.email, role: u.role, avatar: u.avatar || u.image || ''
  }));

  // Ensure default agency configs exist
  if (agency) {
    let modified = false;
    if (!agency.plan) { agency.plan = 'Professional'; modified = true; }
    if (!agency.bhkOptions || agency.bhkOptions.length === 0) {
      agency.bhkOptions = DEFAULT_BHK_OPTIONS;
      modified = true;
    }
    if (!agency.propertyTypes || agency.propertyTypes.length === 0) {
      agency.propertyTypes = DEFAULT_PROPERTY_TYPES;
      modified = true;
    }
    if (!agency.leadSources || agency.leadSources.length === 0) {
      agency.leadSources = DEFAULT_LEAD_SOURCES;
      modified = true;
    }
    if (!agency.propertySpecs || agency.propertySpecs.length === 0) {
      agency.propertySpecs = DEFAULT_PROPERTY_SPECS;
      modified = true;
    }
    if (!agency.constructionStages || agency.constructionStages.length === 0) {
      agency.constructionStages = DEFAULT_CONSTRUCTION_STAGES;
      modified = true;
    }
    if (!agency.vastuOptions || agency.vastuOptions.length === 0) {
      agency.vastuOptions = DEFAULT_VASTU_FACINGS;
      modified = true;
    }
    if (!agency.dealStages || agency.dealStages.length === 0) {
      agency.dealStages = DEFAULT_DEAL_STAGES;
      modified = true;
    }
    if (!agency.parkingOptions || agency.parkingOptions.length === 0) {
      agency.parkingOptions = DEFAULT_PARKING_OPTIONS;
      modified = true;
    }
    if (!agency.propertyStatuses || agency.propertyStatuses.length === 0) {
      agency.propertyStatuses = DEFAULT_PROPERTY_STATUSES;
      modified = true;
    }
    if (!agency.leadStatuses || agency.leadStatuses.length === 0) {
      agency.leadStatuses = DEFAULT_LEAD_STATUSES;
      modified = true;
    }
    if (!agency.siteVisitStatuses || agency.siteVisitStatuses.length === 0) {
      agency.siteVisitStatuses = DEFAULT_SITE_VISIT_STATUSES;
      modified = true;
    }
    if (!agency.taskStatuses || agency.taskStatuses.length === 0) {
      agency.taskStatuses = DEFAULT_TASK_STATUSES;
      modified = true;
    }
    if (!agency.clientStatuses || agency.clientStatuses.length === 0) {
      agency.clientStatuses = DEFAULT_CLIENT_STATUSES;
      modified = true;
    }
    if (!agency.invoiceStatuses || agency.invoiceStatuses.length === 0) {
      agency.invoiceStatuses = DEFAULT_INVOICE_STATUSES;
      modified = true;
    }
    if (!agency.statusColors || typeof agency.statusColors !== 'object') {
      agency.statusColors = { ...DEFAULT_AGENCY_STATUS_COLORS };
      modified = true;
    } else {
      let colorsUpdated = false;
      for (const [key, val] of Object.entries(DEFAULT_AGENCY_STATUS_COLORS)) {
        if (!agency.statusColors[key]) {
          agency.statusColors[key] = val;
          colorsUpdated = true;
        }
      }
      if (colorsUpdated) modified = true;
    }
    if (!agency.timezone) {
      agency.timezone = 'Asia/Kolkata';
      modified = true;
    }
    if (!agency.fontFamily) {
      agency.fontFamily = 'roboto';
      modified = true;
    }
    if (!agency.colorScheme) {
      agency.colorScheme = 'emerald';
      modified = true;
    }
    if (!agency.whatsapp) {
      agency.whatsapp = agency.phone || agency.ownerPhone || '+91 98200 12345';
      modified = true;
    }
    if (!agency.phone) {
      agency.phone = agency.whatsapp;
      modified = true;
    }
    if (!agency.notificationPrefs) {
      agency.notificationPrefs = {
        'Support ticket updates': { inApp: true, email: true },
        'New lead assigned': { inApp: true, email: true },
        'Task reminder': { inApp: true, email: false },
        'Site visit reminder': { inApp: true, email: true },
      };
      modified = true;
    } else if (!agency.notificationPrefs['Support ticket updates']) {
      agency.notificationPrefs['Support ticket updates'] = { inApp: true, email: true };
      modified = true;
    }
    if (!agency.invoiceSettings) {
      agency.invoiceSettings = {
        ...DEFAULT_INVOICE_SETTINGS,
        agencyName: agency.name || DEFAULT_INVOICE_SETTINGS.agencyName,
        accountName: `${agency.name || DEFAULT_INVOICE_SETTINGS.agencyName} Escrow Advisory`
      };
      modified = true;
    }
    if (modified) await saveDb(db);
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || user.image || '',
    image: user.avatar || user.image || '',
    phone: user.phone || '',
    agencyId: user.agencyId,
    twoFactorEnabled: !!user.twoFactorEnabled,
    backupCodesRemaining: Array.isArray(user.twoFactorBackupCodes) ? user.twoFactorBackupCodes.length : 0
  };

  const safeAgency = agency ? (() => {
    const { inviteToken: _omit, ...rest } = agency as any;
    return rest;
  })() : agency;

  return NextResponse.json({ user: safeUser, agency: safeAgency, users: agencyUsers });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, errorResponse: jsonErr } = await safeJson(req);
  if (jsonErr) return jsonErr;

  const db = await getDb();
  const sessionUserEmail = session.user.email?.toLowerCase().trim();
  const sessionUserId = (session.user as any).id;
  const user = db.users.find(u => (sessionUserId && u.id === sessionUserId) || (sessionUserEmail && u.email?.toLowerCase().trim() === sessionUserEmail));
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const agencyIndex = db.agencies.findIndex(a => a.id === user.agencyId);
  if (agencyIndex === -1) return NextResponse.json({ error: 'Agency not found' }, { status: 404 });

  const { action } = data;
  const userRole = normalizeRole(user.role);
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const canConfigureAgency = canManageFinancials(userRole, isSuperAdmin);
  let invitedTemporaryPassword: string | undefined = undefined;
  let new2FASetupPayload: { secret?: string; backupCodes?: string[] } | undefined = undefined;

  if (action === 'updateAgency') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Only Owners, Managers, or Admins can update agency profile settings.' }, { status: 403 });
    }
    const cleanAgencyName = cleanStr(data.agencyName, 120);
    if (cleanAgencyName) db.agencies[agencyIndex].name = cleanAgencyName;
    const cleanCountry = cleanStr(data.country, 60);
    if (cleanCountry) db.agencies[agencyIndex].country = cleanCountry;
    const cleanCurrency = cleanStr(data.currency, 10);
    if (cleanCurrency) db.agencies[agencyIndex].currency = cleanCurrency;
    const cleanTz = cleanStr(data.timezone, 60);
    if (cleanTz) db.agencies[agencyIndex].timezone = cleanTz;

    if (typeof data.whatsapp === 'string') {
      const cleanWa = cleanStr(data.whatsapp, 30);
      db.agencies[agencyIndex].whatsapp = cleanWa;
      db.agencies[agencyIndex].phone = cleanWa;
    } else if (typeof data.phone === 'string') {
      const cleanPh = cleanStr(data.phone, 30);
      db.agencies[agencyIndex].phone = cleanPh;
      db.agencies[agencyIndex].whatsapp = cleanPh;
    }
    if (data.logo !== undefined) {
      const cleanLogo = sanitizeMediaUrl(data.logo);
      db.agencies[agencyIndex].logo = cleanLogo;
      db.agencies[agencyIndex].logoUrl = cleanLogo;
    }
  } 
  else if (action === 'updateAgencyLogo') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to change agency logo.' }, { status: 403 });
    }
    const cleanLogo = sanitizeMediaUrl(data.logo);
    db.agencies[agencyIndex].logo = cleanLogo;
    db.agencies[agencyIndex].logoUrl = cleanLogo;
  }
  else if (action === 'updateProfilePhoto') {
    const cleanAvatar = sanitizeMediaUrl(data.avatar);
    user.avatar = cleanAvatar;
    user.image = cleanAvatar;
  }
  else if (action === 'updatePlan') {
    if (!canManageBilling(userRole, isSuperAdmin)) {
      return NextResponse.json({ error: 'Forbidden: Only the Agency Owner can modify subscription plans.' }, { status: 403 });
    }
    const cleanPlan = cleanStr(data.plan, 40);
    if (cleanPlan) db.agencies[agencyIndex].plan = cleanPlan;
  }
  else if (action === 'updateBranding') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to update branding.' }, { status: 403 });
    }
    if (typeof data.fontFamily === 'string') db.agencies[agencyIndex].fontFamily = cleanStr(data.fontFamily, 40);
    if (typeof data.colorScheme === 'string') db.agencies[agencyIndex].colorScheme = cleanStr(data.colorScheme, 40);
    if (data.logo !== undefined) {
      const cleanLogo = sanitizeMediaUrl(data.logo);
      db.agencies[agencyIndex].logo = cleanLogo;
      db.agencies[agencyIndex].logoUrl = cleanLogo;
    }
  }
  else if (action === 'updateConfig') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to update workflow pipelines.' }, { status: 403 });
    }
    if (Array.isArray(data.bhkOptions)) db.agencies[agencyIndex].bhkOptions = sanitizeStringArray(data.bhkOptions);
    if (Array.isArray(data.propertyTypes)) db.agencies[agencyIndex].propertyTypes = sanitizeStringArray(data.propertyTypes);
    if (Array.isArray(data.leadSources)) db.agencies[agencyIndex].leadSources = sanitizeStringArray(data.leadSources);
    if (Array.isArray(data.propertySpecs)) db.agencies[agencyIndex].propertySpecs = sanitizeStringArray(data.propertySpecs);
    if (Array.isArray(data.constructionStages)) db.agencies[agencyIndex].constructionStages = sanitizeStringArray(data.constructionStages);
    if (Array.isArray(data.vastuOptions)) db.agencies[agencyIndex].vastuOptions = sanitizeStringArray(data.vastuOptions);
    if (Array.isArray(data.dealStages)) db.agencies[agencyIndex].dealStages = sanitizeStringArray(data.dealStages);
    if (Array.isArray(data.parkingOptions)) db.agencies[agencyIndex].parkingOptions = sanitizeStringArray(data.parkingOptions);
    if (Array.isArray(data.propertyStatuses)) db.agencies[agencyIndex].propertyStatuses = sanitizeStringArray(data.propertyStatuses);
    if (Array.isArray(data.leadStatuses)) db.agencies[agencyIndex].leadStatuses = sanitizeStringArray(data.leadStatuses);
    if (Array.isArray(data.siteVisitStatuses)) db.agencies[agencyIndex].siteVisitStatuses = sanitizeStringArray(data.siteVisitStatuses);
    if (Array.isArray(data.taskStatuses)) db.agencies[agencyIndex].taskStatuses = sanitizeStringArray(data.taskStatuses);
    if (Array.isArray(data.clientStatuses)) db.agencies[agencyIndex].clientStatuses = sanitizeStringArray(data.clientStatuses);
    if (Array.isArray(data.invoiceStatuses)) db.agencies[agencyIndex].invoiceStatuses = sanitizeStringArray(data.invoiceStatuses);
    if (data.statusColors && typeof data.statusColors === 'object' && !Array.isArray(data.statusColors)) {
      const cleanColors: Record<string, string> = {};
      for (const [k, v] of Object.entries(data.statusColors)) {
        if (typeof v === 'string') cleanColors[cleanStr(k, 60)] = cleanStr(v, 30);
      }
      db.agencies[agencyIndex].statusColors = {
        ...(db.agencies[agencyIndex].statusColors || {}),
        ...cleanColors
      };
    }
  }
  else if (action === 'updateStatusColors') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to modify status colors.' }, { status: 403 });
    }
    if (data.statusColors && typeof data.statusColors === 'object' && !Array.isArray(data.statusColors)) {
      const cleanColors: Record<string, string> = {};
      for (const [k, v] of Object.entries(data.statusColors)) {
        if (typeof v === 'string') cleanColors[cleanStr(k, 60)] = cleanStr(v, 30);
      }
      db.agencies[agencyIndex].statusColors = {
        ...(db.agencies[agencyIndex].statusColors || {}),
        ...cleanColors
      };
      await saveDb(db);
      return NextResponse.json({
        success: true,
        statusColors: db.agencies[agencyIndex].statusColors
      });
    }
  }
  else if (action === 'updateInvoiceSettings') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Only Owners, Managers, or Admins can edit bank, UPI, or GST billing details.' }, { status: 403 });
    }
    const inv = data.invoiceSettings && typeof data.invoiceSettings === 'object' ? data.invoiceSettings : {};
    db.agencies[agencyIndex].invoiceSettings = {
      agencyName: cleanStr(inv.agencyName ?? db.agencies[agencyIndex].name ?? '', 120),
      tagline: cleanStr(inv.tagline ?? '', 160),
      gstin: cleanStr(inv.gstin ?? '', 30),
      reraReg: cleanStr(inv.reraReg ?? '', 60),
      address: cleanStr(inv.address ?? '', 300),
      phone: cleanStr(inv.phone ?? '', 30),
      email: cleanStr(inv.email ?? '', 120),
      pan: cleanStr(inv.pan ?? '', 20),
      accountName: cleanStr(inv.accountName ?? '', 120),
      bankName: cleanStr(inv.bankName ?? '', 120),
      accountType: cleanStr(inv.accountType ?? 'Current', 30),
      accountNumber: cleanStr(inv.accountNumber ?? '', 40),
      ifscCode: cleanStr(inv.ifscCode ?? '', 20),
      upiId: cleanStr(inv.upiId ?? '', 80),
      placeOfSupply: cleanStr(inv.placeOfSupply ?? '', 80),
      sacCode: cleanStr(inv.sacCode ?? '', 20),
      defaultNotes: cleanStr(inv.defaultNotes ?? '', 500),
      enableGstTaxation: Boolean(inv.enableGstTaxation)
    };
    await saveDb(db);
    return NextResponse.json({ success: true, invoiceSettings: db.agencies[agencyIndex].invoiceSettings });
  }
  else if (action === 'updateNotifications') {
    if (!canConfigureAgency) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to update agency notification defaults.' }, { status: 403 });
    }
    if (data.notificationPrefs && typeof data.notificationPrefs === 'object' && !Array.isArray(data.notificationPrefs)) {
      const cleanedPrefs: Record<string, { inApp: boolean; email: boolean }> = {};
      for (const [k, v] of Object.entries(data.notificationPrefs)) {
        if (v && typeof v === 'object') {
          cleanedPrefs[cleanStr(k, 80)] = {
            inApp: Boolean((v as any).inApp),
            email: Boolean((v as any).email),
          };
        }
      }
      db.agencies[agencyIndex].notificationPrefs = cleanedPrefs;
    }
  }
  else if (action === 'inviteUser') {
    if (!canInviteUsers(userRole, isSuperAdmin)) {
      return NextResponse.json({ error: `Forbidden: ${userRole} accounts cannot invite team members. Only the Agency Owner and Managers have permission.` }, { status: 403 });
    }
    if (!isValidEmail(data.email)) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 });
    }
    const cleanRole = (data.role || 'AGENT').toUpperCase().trim();
    const allowedRoles = getAllowedInviteRoles(userRole, isSuperAdmin);
    if (!allowedRoles.includes(cleanRole as any)) {
      return NextResponse.json({ error: `Forbidden: As a ${userRole}, you can only invite: ${allowedRoles.join(', ')}.` }, { status: 403 });
    }

    const cleanName = sanitizeString(data.name || 'Team Member');
    const existing = db.users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (existing) return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
    
    // Generate random 12-digit temporary password
    const temporaryPassword = generateRandom12Digits();
    const defaultPassword = await bcrypt.hash(temporaryPassword, 10);
    invitedTemporaryPassword = temporaryPassword;
    const newUserId = generateSecureId('usr_');
    const newUser = {
      id: newUserId,
      agencyId: user.agencyId,
      name: cleanName,
      email: data.email.toLowerCase().trim(),
      role: cleanRole,
      password: defaultPassword,
      passwordHash: defaultPassword,
      twoFactorEnabled: false,
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);

    // Add notification WITHOUT storing plaintext temporary password
    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'New Team Member Invited',
      message: `${cleanName} (${data.email.toLowerCase().trim()}) was invited as ${cleanRole}.`,
      type: 'info',
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  else if (action === 'removeUser') {
    const cleanEmail = (data.email || '').toLowerCase().trim();
    const target = db.users.find(u => 
      (u.id === data.userId || (cleanEmail && u.email?.toLowerCase().trim() === cleanEmail)) && 
      (u.agencyId === user.agencyId || isSuperAdmin)
    );
    if (!target) {
      return NextResponse.json({ error: 'User not found in your agency team' }, { status: 404 });
    }

    const check = canRemoveUser(userRole, target.role, isSuperAdmin);
    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 403 });
    }

    if (target.id === user.id) {
      return NextResponse.json({ error: 'You cannot remove your own account' }, { status: 400 });
    }

    const targetIdx = db.users.findIndex(u => u.id === target.id);
    const removedUserName = target.name;
    db.users.splice(targetIdx, 1);

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'Team Member Removed 🗑️',
      message: `${removedUserName} was removed from the agency roster.`,
      type: 'warning',
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  else if (action === 'updateUserRole') {
    const cleanRole = (data.role || '').toUpperCase().trim();
    const cleanEmail = (data.email || '').toLowerCase().trim();
    const target = db.users.find(u => 
      (u.id === data.userId || (cleanEmail && u.email?.toLowerCase().trim() === cleanEmail)) && 
      (u.agencyId === user.agencyId || isSuperAdmin)
    );
    if (!target) {
      return NextResponse.json({ error: 'User not found in your agency team' }, { status: 404 });
    }

    const check = canUpdateUserRole(userRole, target.role, cleanRole, isSuperAdmin);
    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 403 });
    }

    target.role = cleanRole;

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'Role Updated 🛡️',
      message: `${target.name}'s role was updated to ${cleanRole}.`,
      type: 'info',
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  else if (action === 'enable2FA') {
    const generatedSecret = user.twoFactorSecret || `AGLD-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const generatedCodes = generateSecureBackupCodes(5);
    user.twoFactorEnabled = true;
    user.twoFactorSecret = generatedSecret;
    user.twoFactorBackupCodes = generatedCodes;
    new2FASetupPayload = { secret: generatedSecret, backupCodes: generatedCodes };

    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: generateSecureId('aud_'),
      agencyId: user.agencyId,
      userId: user.id,
      userName: user.name || 'User',
      action: 'UPDATE',
      entity: 'UserSecurity',
      entityId: user.id,
      details: 'Two-Factor Authentication was enabled',
      createdAt: new Date().toISOString()
    });

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'Two-Factor Authentication Activated 🛡️',
      message: 'Two-Factor Authentication (TOTP Authenticator) was successfully configured on your account.',
      type: 'system',
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  else if (action === 'disable2FA') {
    user.twoFactorEnabled = false;

    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: generateSecureId('aud_'),
      agencyId: user.agencyId,
      userId: user.id,
      userName: user.name || 'User',
      action: 'UPDATE',
      entity: 'UserSecurity',
      entityId: user.id,
      details: 'Two-Factor Authentication was disabled',
      createdAt: new Date().toISOString()
    });

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'Two-Factor Authentication Disabled ⚠️',
      message: 'Two-Factor Authentication has been turned off for your account.',
      type: 'warning',
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  else if (action === 'changePassword') {
    const { currentPassword, newPassword } = data;
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current password and new password are required' }, { status: 400 });
    }
    
    // Check new password strength
    const passwordCheck = isValidPassword(newPassword);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.reason }, { status: 400 });
    }

    const passHash = user.passwordHash || user.password;
    let isValid = false;
    if (passHash) {
      isValid = await bcrypt.compare(currentPassword, passHash);
    }
    if (!isValid) return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 });
    
    const newHash = await bcrypt.hash(newPassword, 10);
    user.password = newHash;
    user.passwordHash = newHash;

    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: generateSecureId('notif_'),
      agencyId: user.agencyId,
      userId: user.id,
      title: 'Password Changed 🔒',
      message: 'Your account password was updated securely.',
      type: 'system',
      read: false,
      createdAt: new Date().toISOString()
    });
  }

  await saveDb(db);
  const updatedAgencyUsers = db.users.filter(u => u.agencyId === user.agencyId).map(u => ({
    id: u.id, name: u.name, email: u.email, role: u.role
  }));
  const safeAgencyAfterSave = (() => {
    const { inviteToken: _omit, ...rest } = db.agencies[agencyIndex] as any;
    return rest;
  })();

  return NextResponse.json({
    success: true,
    temporaryPassword: invitedTemporaryPassword,
    agency: safeAgencyAfterSave,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: !!user.twoFactorEnabled,
      backupCodesRemaining: Array.isArray(user.twoFactorBackupCodes) ? user.twoFactorBackupCodes.length : 0,
      ...(new2FASetupPayload ? { twoFactorSecret: new2FASetupPayload.secret, twoFactorBackupCodes: new2FASetupPayload.backupCodes } : {})
    },
    users: updatedAgencyUsers
  });
}
