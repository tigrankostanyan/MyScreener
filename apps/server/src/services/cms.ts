import crypto from 'crypto';
import type { UploadedFile } from 'express-fileupload';
import { SiteSetting, HeroSetting, PlanConfig, StoredFile, Review, LandingSection } from '../models/index.js';
import { FileStorage, throwIfUploadFailed } from './storage/FileStorage.js';
import { SUBSCRIPTION_PLANS } from './billing/planConfig.js';
import { AppError } from '../utils/appError.js';
import type { PlanDefinition, SubscriptionPlanId } from '../types/index.js';

function genId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export interface SiteSettingsDTO {
  id: string;
  siteName: string;
  tagline: string;
  supportEmail: string;
  logoUrl: string | null;
  announcementEnabled: boolean;
  announcementText: string;
  footerText: string;
  maintenanceMode: boolean;
  updatedAt: number | null;
}

export interface HeroSettingsDTO {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2Prefix: string;
  titleLine2Accent: string;
  subtitle: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  backgroundImageUrl: string | null;
  updatedAt: number | null;
}

export interface ReviewDTO {
  id: string;
  authorName: string;
  authorMeta: string;
  rating: number;
  title: string;
  body: string;
  visible: boolean;
  sortOrder: number;
  createdAt: number;
}

export interface StepItemDTO {
  num: string;
  title: string;
  description: string;
}

export interface StepsSectionDTO {
  title: string;
  accentTitle: string;
  subtitle: string;
  items: StepItemDTO[];
  updatedAt: number | null;
}

const DEFAULT_STEPS: StepItemDTO[] = [
  {
    num: '01',
    title: 'Create Account.',
    description:
      'Sign in with Google or email in seconds — instant access to live multi-venue order books with zero setup friction.',
  },
  {
    num: '02',
    title: 'Configure Wall Filters.',
    description:
      'Set your USD liquidity thresholds, volume spikes, funding anomalies, and sub-50ms Telegram or webhook alerts.',
  },
  {
    num: '03',
    title: 'Start Screening.',
    description:
      'Track 5,240+ spot, perpetual, and US equity pairs across 10+ exchanges in 250ms with institutional-grade tools.',
  },
];

const DEFAULT_REVIEWS: Array<{ authorName: string; authorMeta: string; rating: number; title: string; body: string }> = [
  {
    authorName: 'Alex M.',
    authorMeta: '2 days ago · US',
    rating: 5,
    title: 'Caught a $6M BTC wall before the bounce',
    body: 'The 250ms L2 wall detection is genuinely faster than anything else I have used. Spotted an institutional bid wall on Binance Perp and caught the entire reversal cleanly.',
  },
  {
    authorName: 'Marcus K.',
    authorMeta: '5 days ago · UK',
    rating: 5,
    title: 'Zero lag across 10+ exchanges',
    body: 'Running multi-venue funding and open interest filters used to require three different tabs. MyScreener puts Binance, Bybit, OKX, and US equities in one crisp terminal.',
  },
  {
    authorName: 'Elena V.',
    authorMeta: '1 week ago · DE',
    rating: 5,
    title: 'Telegram wall alerts are instant',
    body: 'Configured HMAC webhooks and Telegram alerts for confirmed walls above $2M. Delivery is literally sub-second and completely eliminated staring at charts all day.',
  },
  {
    authorName: 'Daniel R.',
    authorMeta: '2 weeks ago · CA',
    rating: 5,
    title: 'Best L2 order flow UI in crypto',
    body: 'Most order book tools look like 2005 spreadsheets. This feels like a modern institutional workstation—clean imbalance bars, crisp depth ladders, and zero clutter.',
  },
  {
    authorName: 'Sophia T.',
    authorMeta: '3 weeks ago · SG',
    rating: 5,
    title: 'Spoofing filter saved me multiple times',
    body: 'Distinguishing between Forming and Confirmed walls with live duration tracking makes a massive difference. No more chasing fake liquidity sweeps.',
  },
  {
    authorName: 'DavidFx',
    authorMeta: '4 days ago · NL',
    rating: 5,
    title: 'Smooth experience from day one',
    body: 'Quick response every time I reach out to support. The screener presets and custom watchlists make morning prep take 2 minutes instead of 40.',
  },
  {
    authorName: 'Liam H.',
    authorMeta: '1 week ago · AU',
    rating: 5,
    title: 'Finally real institutional order flow',
    body: 'Having volume spike detection right next to live bid/ask wall distance % gives me an immediate edge on SOL and ETH perpetual breakouts.',
  },
  {
    authorName: 'Kenji N.',
    authorMeta: '2 weeks ago · JP',
    rating: 5,
    title: 'Rock-solid during high volatility',
    body: 'Even during CPI spikes when other web terminals freeze up, MyScreener keeps streaming 250ms order book updates without dropping a single frame.',
  },
  {
    authorName: 'Arman S.',
    authorMeta: '3 weeks ago · AM',
    rating: 5,
    title: 'Worth every cent for active scalpers',
    body: 'Paid for my annual subscription on the very first week just by tracking NVDA and BTC liquidity clusters. Cleanest trading workflow I have ever used.',
  },
  {
    authorName: 'Chloe B.',
    authorMeta: '1 month ago · CH',
    rating: 5,
    title: 'All-in-one workstation that actually delivers',
    body: 'Replaced two paid data feeds with MyScreener. The L2 Focus view with whale tracer events and depth chart is ridiculously accurate.',
  },
];

export interface ManagedPlanDTO extends PlanDefinition {
  enabled: boolean;
  updatedAt?: number | null;
}

function normalizeFile(fileInput: UploadedFile | UploadedFile[] | undefined): UploadedFile | null {
  if (!fileInput) return null;
  return Array.isArray(fileInput) ? fileInput[0] || null : fileInput;
}

async function getOrCreateSiteSetting(): Promise<SiteSetting> {
  const [record] = await SiteSetting.findOrCreate({
    where: { id: 'default' },
    defaults: {
      id: 'default',
      siteName: 'MyScreener',
      tagline: 'Real-time Multi-Exchange Crypto & Order Book Screener',
      supportEmail: 'support@myscreener.io',
      logoUrl: null,
      announcementEnabled: 0,
      announcementText: '',
      footerText: '',
      maintenanceMode: 0,
      updatedAt: Date.now(),
    },
  });
  return record;
}

async function getOrCreateHeroSetting(): Promise<HeroSetting> {
  const [record] = await HeroSetting.findOrCreate({
    where: { id: 'default' },
    defaults: {
      id: 'default',
      eyebrow: '',
      titleLine1: '',
      titleLine2Prefix: '',
      titleLine2Accent: '',
      subtitle: '',
      primaryCtaText: '',
      secondaryCtaText: '',
      backgroundImageUrl: null,
      updatedAt: Date.now(),
    },
  });
  return record;
}

function normalizeMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/images/')) {
    return `/api${trimmed}`;
  }
  return trimmed;
}

function toSiteDTO(row: SiteSetting, logoFile?: StoredFile | null): SiteSettingsDTO {
  return {
    id: row.id,
    siteName: row.siteName || 'MyScreener',
    tagline: row.tagline || '',
    supportEmail: row.supportEmail || '',
    logoUrl: normalizeMediaUrl(logoFile?.url || row.logoUrl),
    announcementEnabled: Boolean(row.announcementEnabled),
    announcementText: row.announcementText || '',
    footerText: row.footerText || '',
    maintenanceMode: Boolean(row.maintenanceMode),
    updatedAt: row.updatedAt ? Number(row.updatedAt) : null,
  };
}

function toHeroDTO(row: HeroSetting, heroFile?: StoredFile | null): HeroSettingsDTO {
  return {
    id: row.id,
    eyebrow: row.eyebrow || '',
    titleLine1: row.titleLine1 || '',
    titleLine2Prefix: row.titleLine2Prefix || '',
    titleLine2Accent: row.titleLine2Accent || '',
    subtitle: row.subtitle || '',
    primaryCtaText: row.primaryCtaText || '',
    secondaryCtaText: row.secondaryCtaText || '',
    backgroundImageUrl: normalizeMediaUrl(heroFile?.url || row.backgroundImageUrl),
    updatedAt: row.updatedAt ? Number(row.updatedAt) : null,
  };
}

export const cmsService = {
  async getSiteSettings(): Promise<SiteSettingsDTO> {
    const record = await getOrCreateSiteSetting();
    const logoFile = await StoredFile.findOne({
      where: { tableName: 'site_settings', rowId: record.id, nameUsed: 'logo_img' },
      order: [['createdAt', 'DESC']],
    });
    return toSiteDTO(record, logoFile);
  },

  async updateSiteSettings(body: Record<string, any> = {}, files?: Record<string, any>): Promise<SiteSettingsDTO> {
    const record = await getOrCreateSiteSetting();
    const existingFiles = await StoredFile.findAll({
      where: { tableName: 'site_settings', rowId: record.id },
    });

    const payload: Partial<SiteSetting> = { updatedAt: Date.now() };
    if (typeof body.siteName === 'string' && body.siteName.trim()) {
      payload.siteName = body.siteName.trim().slice(0, 120);
    }
    if (typeof body.tagline === 'string') payload.tagline = body.tagline.trim().slice(0, 255);
    if (typeof body.supportEmail === 'string') payload.supportEmail = body.supportEmail.trim().slice(0, 255);
    if (typeof body.announcementText === 'string') payload.announcementText = body.announcementText.trim().slice(0, 500);
    if (typeof body.footerText === 'string') payload.footerText = body.footerText.trim().slice(0, 500);
    if (body.announcementEnabled !== undefined) {
      payload.announcementEnabled =
        body.announcementEnabled === true || body.announcementEnabled === 'true' || body.announcementEnabled === 1 || body.announcementEnabled === '1'
          ? 1
          : 0;
    }
    if (body.maintenanceMode !== undefined) {
      payload.maintenanceMode =
        body.maintenanceMode === true || body.maintenanceMode === 'true' || body.maintenanceMode === 1 || body.maintenanceMode === '1'
          ? 1
          : 0;
    }

    const uploadedLogo = normalizeFile(files?.logo_img);
    if (uploadedLogo) {
      const storage = new FileStorage(
        { id: record.id, tableName: 'site_settings', files: existingFiles },
        uploadedLogo,
        { title: 'Site Logo' },
      );
      const result = await storage.replace('logo_img');
      throwIfUploadFailed(result, 'Failed to upload site logo.');
      if (result.table) {
        await StoredFile.create({
          id: genId('file'),
          tableName: result.table.tableName,
          rowId: result.table.rowId,
          colName: result.table.colName,
          title: result.table.title,
          nameOriginal: result.table.nameOriginal,
          nameUsed: result.table.nameUsed,
          name: result.table.name,
          ext: result.table.ext,
          type: result.table.type,
          sizesJson: JSON.stringify(result.table.sizes),
          url: result.table.url,
          sort: 0,
          createdAt: Date.now(),
        });
        payload.logoUrl = result.table.url;
      }
    } else if (typeof body.logoUrl === 'string') {
      payload.logoUrl = body.logoUrl.trim() || null;
    }

    await record.update(payload);
    return this.getSiteSettings();
  },

  async deleteSiteLogo(): Promise<void> {
    const record = await getOrCreateSiteSetting();
    const existing = await StoredFile.findAll({
      where: { tableName: 'site_settings', rowId: record.id, nameUsed: 'logo_img' },
    });
    for (const f of existing) {
      await f.destroy();
    }
    await record.update({ logoUrl: null, updatedAt: Date.now() });
  },

  async getHeroSettings(): Promise<HeroSettingsDTO> {
    const record = await getOrCreateHeroSetting();
    const heroFile = await StoredFile.findOne({
      where: { tableName: 'hero_settings', rowId: record.id, nameUsed: 'hero_img' },
      order: [['createdAt', 'DESC']],
    });
    return toHeroDTO(record, heroFile);
  },

  async updateHeroSettings(body: Record<string, any> = {}, files?: Record<string, any>): Promise<HeroSettingsDTO> {
    const record = await getOrCreateHeroSetting();
    const existingFiles = await StoredFile.findAll({
      where: { tableName: 'hero_settings', rowId: record.id },
    });

    const payload: Partial<HeroSetting> = { updatedAt: Date.now() };
    const textKeys = [
      'eyebrow',
      'titleLine1',
      'titleLine2Prefix',
      'titleLine2Accent',
      'subtitle',
      'primaryCtaText',
      'secondaryCtaText',
    ] as const;

    for (const key of textKeys) {
      if (typeof body[key] === 'string') {
        (payload as any)[key] = body[key].trim();
      }
    }

    const uploadedHero = normalizeFile(files?.hero_img);
    if (uploadedHero) {
      const storage = new FileStorage(
        { id: record.id, tableName: 'hero_settings', files: existingFiles },
        uploadedHero,
        { title: 'Hero Image' },
      );
      const result = await storage.replace('hero_img');
      throwIfUploadFailed(result, 'Failed to upload hero image.');
      if (result.table) {
        await StoredFile.create({
          id: genId('file'),
          tableName: result.table.tableName,
          rowId: result.table.rowId,
          colName: result.table.colName,
          title: result.table.title,
          nameOriginal: result.table.nameOriginal,
          nameUsed: result.table.nameUsed,
          name: result.table.name,
          ext: result.table.ext,
          type: result.table.type,
          sizesJson: JSON.stringify(result.table.sizes),
          url: result.table.url,
          sort: 0,
          createdAt: Date.now(),
        });
        payload.backgroundImageUrl = result.table.url;
      }
    } else if (typeof body.backgroundImageUrl === 'string') {
      payload.backgroundImageUrl = body.backgroundImageUrl.trim() || null;
    }

    await record.update(payload);
    return this.getHeroSettings();
  },

  async deleteHeroImage(): Promise<void> {
    const record = await getOrCreateHeroSetting();
    const existing = await StoredFile.findAll({
      where: { tableName: 'hero_settings', rowId: record.id, nameUsed: 'hero_img' },
    });
    for (const f of existing) {
      await f.destroy();
    }
    await record.update({ backgroundImageUrl: null, updatedAt: Date.now() });
  },

  async getEffectivePlans(): Promise<ManagedPlanDTO[]> {
    const overrides = await PlanConfig.findAll();
    const overrideMap = new Map(overrides.map((o) => [o.id, o]));

    return (['FREE', 'PRO', 'ADVANCED'] as SubscriptionPlanId[]).map((planId) => {
      const base = SUBSCRIPTION_PLANS[planId];
      const ov = overrideMap.get(planId);
      if (!ov) {
        return { ...base, enabled: true, updatedAt: null };
      }

      let parsedFeatures = base.features;
      let parsedLimits = base.limits;
      try {
        const f = JSON.parse(ov.featuresJson);
        if (Array.isArray(f) && f.length > 0) parsedFeatures = f;
      } catch {}
      try {
        const l = JSON.parse(ov.limitsJson);
        if (l && typeof l === 'object') parsedLimits = { ...base.limits, ...l };
      } catch {}

      return {
        ...base,
        name: ov.name || base.name,
        description: ov.description || base.description,
        badge: ov.badge ?? base.badge,
        priceMonthlyUsd: Number(ov.priceMonthlyUsd),
        priceYearlyUsd: Number(ov.priceYearlyUsd),
        popular: Boolean(ov.popular),
        enabled: Boolean(ov.enabled),
        features: parsedFeatures,
        limits: parsedLimits,
        updatedAt: ov.updatedAt ? Number(ov.updatedAt) : null,
      };
    });
  },

  async updatePlanConfig(planIdRaw: string, body: Record<string, any>): Promise<ManagedPlanDTO> {
    const planId = planIdRaw.toUpperCase() as SubscriptionPlanId;
    if (!['FREE', 'PRO', 'ADVANCED'].includes(planId)) {
      throw new AppError('Plan must be FREE, PRO, or ADVANCED', 400, 'INVALID_PLAN');
    }

    const base = SUBSCRIPTION_PLANS[planId];
    const existing = await PlanConfig.findByPk(planId);

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : (existing?.name || base.name);
    const description = typeof body.description === 'string' ? body.description.trim() : (existing?.description || base.description);
    const badge = typeof body.badge === 'string' ? body.badge.trim().slice(0, 64) : (existing?.badge ?? base.badge ?? null);
    const priceMonthlyUsd = body.priceMonthlyUsd !== undefined ? Math.max(0, Number(body.priceMonthlyUsd) || 0) : (existing?.priceMonthlyUsd ?? base.priceMonthlyUsd);
    const priceYearlyUsd = body.priceYearlyUsd !== undefined ? Math.max(0, Number(body.priceYearlyUsd) || 0) : (existing?.priceYearlyUsd ?? base.priceYearlyUsd);
    const popular = body.popular !== undefined ? (body.popular ? 1 : 0) : (existing?.popular ?? (base.popular ? 1 : 0));
    const enabled = body.enabled !== undefined ? (body.enabled ? 1 : 0) : (existing?.enabled ?? 1);

    let features: string[] = base.features;
    if (Array.isArray(body.features)) {
      features = body.features.map((f: any) => String(f).trim()).filter(Boolean);
    } else if (existing?.featuresJson) {
      try {
        features = JSON.parse(existing.featuresJson);
      } catch {}
    }

    let limits = { ...base.limits };
    if (existing?.limitsJson) {
      try {
        limits = { ...limits, ...JSON.parse(existing.limitsJson) };
      } catch {}
    }
    if (body.limits && typeof body.limits === 'object') {
      limits = { ...limits, ...body.limits };
    }

    const payload = {
      id: planId,
      name,
      description,
      badge,
      priceMonthlyUsd,
      priceYearlyUsd,
      popular,
      enabled,
      featuresJson: JSON.stringify(features),
      limitsJson: JSON.stringify(limits),
      updatedAt: Date.now(),
    };

    if (existing) {
      await existing.update(payload);
    } else {
      await PlanConfig.create(payload);
    }

    const plans = await this.getEffectivePlans();
    return plans.find((p) => p.id === planId)!;
  },

  async listMedia() {
    const files = await StoredFile.findAll({ order: [['createdAt', 'DESC']], limit: 200 });
    return files.map((f) => ({
      id: f.id,
      tableName: f.tableName,
      rowId: f.rowId,
      nameOriginal: f.nameOriginal,
      nameUsed: f.nameUsed,
      name: f.name,
      ext: f.ext,
      type: f.type,
      url: normalizeMediaUrl(f.url) || f.url,
      title: f.title,
      sizes: (() => {
        try {
          return JSON.parse(f.sizesJson);
        } catch {
          return {};
        }
      })(),
      createdAt: Number(f.createdAt),
    }));
  },

  async deleteMedia(fileId: string): Promise<void> {
    const file = await StoredFile.findByPk(fileId);
    if (!file) {
      throw new AppError('File not found.', 404, 'NOT_FOUND');
    }
    const deletedUrl = file.url;
    const normalizedDeletedUrl = normalizeMediaUrl(deletedUrl);
    const urlsToClear = Array.from(new Set([deletedUrl, normalizedDeletedUrl].filter(Boolean) as string[]));
    await file.destroy();
    await SiteSetting.update({ logoUrl: null, updatedAt: Date.now() }, { where: { logoUrl: urlsToClear } });
    await HeroSetting.update({ backgroundImageUrl: null, updatedAt: Date.now() }, { where: { backgroundImageUrl: urlsToClear } });
  },

  async listReviews(onlyVisible = false): Promise<ReviewDTO[]> {
    const count = await Review.count();
    if (count === 0) {
      const now = Date.now();
      await Promise.all(
        DEFAULT_REVIEWS.map((r, idx) =>
          Review.create({
            id: genId('rev'),
            authorName: r.authorName,
            authorMeta: r.authorMeta,
            rating: r.rating,
            title: r.title,
            body: r.body,
            visible: 1,
            sortOrder: idx,
            createdAt: now - (DEFAULT_REVIEWS.length - idx) * 1000,
          }),
        ),
      );
    }
    const rows = await Review.findAll({
      where: onlyVisible ? { visible: 1 } : undefined,
      order: [
        ['sortOrder', 'ASC'],
        ['createdAt', 'DESC'],
      ],
    });
    return rows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorMeta: r.authorMeta,
      rating: Number(r.rating),
      title: r.title,
      body: r.body,
      visible: Boolean(r.visible),
      sortOrder: Number(r.sortOrder),
      createdAt: Number(r.createdAt),
    }));
  },

  async createReview(body: Record<string, any>): Promise<ReviewDTO> {
    const authorName = String(body.authorName || '').trim();
    const title = String(body.title || '').trim();
    const text = String(body.body || '').trim();
    if (!authorName || !title || !text) {
      throw new AppError('Author name, title, and review text are required.', 400, 'INVALID_REVIEW');
    }
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const row = await Review.create({
      id: genId('rev'),
      authorName: authorName.slice(0, 120),
      authorMeta: String(body.authorMeta || 'Verified Trader').trim().slice(0, 160),
      rating,
      title: title.slice(0, 200),
      body: text,
      visible: body.visible === false ? 0 : 1,
      sortOrder: Number(body.sortOrder) || 0,
      createdAt: Date.now(),
    });
    return {
      id: row.id,
      authorName: row.authorName,
      authorMeta: row.authorMeta,
      rating: Number(row.rating),
      title: row.title,
      body: row.body,
      visible: Boolean(row.visible),
      sortOrder: Number(row.sortOrder),
      createdAt: Number(row.createdAt),
    };
  },

  async updateReview(id: string, body: Record<string, any>): Promise<ReviewDTO> {
    const row = await Review.findByPk(id);
    if (!row) throw new AppError('Review not found.', 404, 'NOT_FOUND');

    const forbiddenFields = ['authorName', 'authorMeta', 'title', 'body', 'rating'];
    const attemptedEdit = forbiddenFields.some((key) => body[key] !== undefined);
    if (attemptedEdit) {
      throw new AppError(
        'Editing review content is not permitted. Only visibility status can be changed.',
        403,
        'REVIEW_EDIT_FORBIDDEN',
      );
    }

    const payload: Partial<Review> = {};
    if (body.visible !== undefined) payload.visible = body.visible ? 1 : 0;
    if (body.sortOrder !== undefined) payload.sortOrder = Number(body.sortOrder) || 0;
    if (Object.keys(payload).length === 0) {
      throw new AppError('No permitted review status fields provided.', 400, 'INVALID_REVIEW_UPDATE');
    }

    await row.update(payload);
    return {
      id: row.id,
      authorName: row.authorName,
      authorMeta: row.authorMeta,
      rating: Number(row.rating),
      title: row.title,
      body: row.body,
      visible: Boolean(row.visible),
      sortOrder: Number(row.sortOrder),
      createdAt: Number(row.createdAt),
    };
  },

  async deleteReview(id: string): Promise<void> {
    const row = await Review.findByPk(id);
    if (!row) throw new AppError('Review not found.', 404, 'NOT_FOUND');
    await row.destroy();
  },

  async getStepsSection(): Promise<StepsSectionDTO> {
    const [row] = await LandingSection.findOrCreate({
      where: { id: 'steps' },
      defaults: {
        id: 'steps',
        title: 'Start Screening',
        accentTitle: 'in Minutes',
        subtitle:
          'Connect to 10+ global exchanges with real-time 250ms L2 wall detection, cross-venue imbalance tracking, and instant Telegram alerts.',
        itemsJson: JSON.stringify(DEFAULT_STEPS),
        updatedAt: Date.now(),
      },
    });
    let items: StepItemDTO[] = DEFAULT_STEPS;
    try {
      const parsed = JSON.parse(row.itemsJson || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) items = parsed;
    } catch {}
    return {
      title: row.title || 'Start Screening',
      accentTitle: row.accentTitle || 'in Minutes',
      subtitle: row.subtitle || '',
      items,
      updatedAt: row.updatedAt ? Number(row.updatedAt) : null,
    };
  },

  async updateStepsSection(body: Record<string, any>): Promise<StepsSectionDTO> {
    const current = await this.getStepsSection();
    const row = await LandingSection.findByPk('steps');
    const items: StepItemDTO[] = Array.isArray(body.items)
      ? body.items
          .map((item: any, idx: number) => ({
            num: String(item.num || `0${idx + 1}`).trim().slice(0, 6),
            title: String(item.title || '').trim().slice(0, 120),
            description: String(item.description || '').trim().slice(0, 400),
          }))
          .filter((item: StepItemDTO) => item.title)
      : current.items;

    const payload = {
      title: typeof body.title === 'string' ? body.title.trim().slice(0, 255) : current.title,
      accentTitle: typeof body.accentTitle === 'string' ? body.accentTitle.trim().slice(0, 255) : current.accentTitle,
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim() : current.subtitle,
      itemsJson: JSON.stringify(items.length > 0 ? items : DEFAULT_STEPS),
      updatedAt: Date.now(),
    };

    if (row) {
      await row.update(payload);
    } else {
      await LandingSection.create({ id: 'steps', ...payload });
    }
    return this.getStepsSection();
  },

  async getPublicContent() {
    const [site, hero, plans, reviews, stepsSection] = await Promise.all([
      this.getSiteSettings(),
      this.getHeroSettings(),
      this.getEffectivePlans(),
      this.listReviews(true),
      this.getStepsSection(),
    ]);
    return {
      site,
      hero,
      plans: plans.filter((p) => p.enabled),
      reviews,
      stepsSection,
    };
  },
};

export default cmsService;
