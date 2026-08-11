import { useLocale } from "@/lib/i18n/provider";
import type { Locale } from "@/lib/i18n";

/**
 * Dashboard & Reports surface strings.
 *
 * The shared dictionaries (src/lib/i18n/dictionaries) own the global keys; these
 * analytics-specific labels live with the feature so the widgets never hardcode
 * a raw English string in JSX and still render correctly under EN/AR + RTL.
 */
const en = {
    openLeads: "Open leads",
    openOpportunities: "Open opportunities",
    pipelineValue: "Pipeline value",
    weightedForecast: "Weighted forecast",
    weightedHint: "value × probability",
    wonThisMonth: "Won this month",
    conversionRate: "Conversion rate",
    followUpsDueToday: "Follow-ups due today",
    overdueTasks: "Overdue tasks",
    leadsByStatus: "Leads by status",
    opportunitiesByStage: "Opportunities by stage",
    pipelineByStage: "Pipeline by stage",
    leadsBySource: "Leads by source",
    conversionFunnel: "Conversion funnel",
    funnelTotal: "Total leads",
    funnelQualified: "Qualified",
    funnelConverted: "Converted",
    noData: "No data",
    winRate: "Win rate",
    won: "Won",
    lost: "Lost",
    wonLossLabel: "{won} won / {lost} lost",
    opportunitiesCount: "{n} opportunities",

    // Chart fallbacks / controls
    count: "Count",
    showData: "Show data",
    hideData: "Hide data",
    dropOff: "drop-off",
    endToEndConversion: "end-to-end conversion",

    // Bullet
    actual: "Actual",
    target: "Target",
    ofTarget: "of target",
    ofTargetShort: "of target",
    targetMet: "target met",
    bandPoor: "Below pace",
    bandOk: "On pace",
    bandGood: "Ahead of pace",

    // Dashboard sections
    summary: "Here's where things stand today.",
    focusToday: "Your focus today",
    followUpsTitle: "Follow-ups",
    myTasksTitle: "My tasks",
    pipelineOverview: "Pipeline overview",
    recentActivity: "Recent activity",
    recentOpportunities: "Recent opportunities",
    allCaughtUp: "All caught up — no follow-ups due.",
    noOpenTasks: "No open tasks. Nice work.",
    noActivity: "No recent activity yet.",
    overdue: "Overdue",
    dueToday: "Due today",
    viewAll: "View all",
    totalLabel: "Total",
    ofPipeline: "of pipeline",
    newLead: "New lead",
    newOpportunity: "New opportunity",
    newTask: "New task",

    // Period selector & toolbar
    periodMonth: "This month",
    periodQuarter: "This quarter",
    periodYear: "This year",
    periodAll: "All time",
    periodCustom: "Custom",
    customRange: "Custom range",
    apply: "Apply",
    exportLabel: "Export",

    // Delta chips
    vsPrevMonth: "vs last month",
    vsPrevQuarter: "vs last quarter",
    vsPrevYear: "vs last year",
    vsPrevPeriod: "vs previous period",
    deltaNew: "new",

    // Report section tabs
    tabOverview: "Overview",
    tabPipeline: "Pipeline",
    tabLeads: "Leads",
    tabTeam: "Team",

    // Chart titles & captions
    revenueTrend: "Revenue trend",
    newLeadsTrend: "New leads trend",
    pipelineCreated: "Pipeline created",
    forecastByMonth: "Forecast by close month",
    lostReasons: "Loss reasons",
    activityMix: "Activity mix",
    repPerformance: "Rep performance",
    leaderboard: "Leaderboard",
    quotaAttainment: "Quota attainment",
    wonVsLost: "Won vs lost",
    trailing12m: "Trailing 12 months",
    trailing6m: "Trailing 6 months",

    // KPI labels
    avgDealSize: "Avg deal size",
    salesCycle: "Sales cycle",
    daysUnit: "days",
    newLeads: "New leads",
    wonInPeriod: "Won",
    openPipeline: "Open pipeline",

    // Forecast buckets & series legend
    forecastOverdue: "Overdue",
    forecastLater: "Later",
    rawPipeline: "Pipeline",
    weightedLabel: "Weighted",

    // Rep performance table
    repName: "Rep",
    repPipeline: "Pipeline",
    repWon: "Won",
    repDeals: "Deals",
    repLeads: "Leads",
    repActivities: "Activities",
    yourPerformance: "Your performance",

    // Misc
    unspecified: "Unspecified",
    valueLabel: "Value",
    shareOfTotal: "of total",
    reportsDescription: "Pipeline, conversion, and win/loss analytics.",
} as const;

export type ReportStrings = Record<keyof typeof en, string>;

const ar: ReportStrings = {
    openLeads: "العملاء المحتملون المفتوحون",
    openOpportunities: "الفرص المفتوحة",
    pipelineValue: "قيمة خط الأنابيب",
    weightedForecast: "التوقع المرجح",
    weightedHint: "القيمة × الاحتمالية",
    wonThisMonth: "المكتسب هذا الشهر",
    conversionRate: "معدل التحويل",
    followUpsDueToday: "المتابعات المستحقة اليوم",
    overdueTasks: "المهام المتأخرة",
    leadsByStatus: "العملاء المحتملون حسب الحالة",
    opportunitiesByStage: "الفرص حسب المرحلة",
    pipelineByStage: "خط الأنابيب حسب المرحلة",
    leadsBySource: "العملاء المحتملون حسب المصدر",
    conversionFunnel: "مسار التحويل",
    funnelTotal: "إجمالي العملاء المحتملين",
    funnelQualified: "مؤهل",
    funnelConverted: "محوّل",
    noData: "لا توجد بيانات",
    winRate: "معدل الفوز",
    won: "مكتسب",
    lost: "خاسر",
    wonLossLabel: "{won} مكتسب / {lost} خاسر",
    opportunitiesCount: "{n} فرصة",

    count: "العدد",
    showData: "عرض البيانات",
    hideData: "إخفاء البيانات",
    dropOff: "انخفاض",
    endToEndConversion: "التحويل الكامل",

    actual: "الفعلي",
    target: "الهدف",
    ofTarget: "من الهدف",
    ofTargetShort: "من الهدف",
    targetMet: "تحقق الهدف",
    bandPoor: "أقل من المعدل",
    bandOk: "ضمن المعدل",
    bandGood: "أعلى من المعدل",

    summary: "إليك ملخص الوضع اليوم.",
    focusToday: "تركيزك اليوم",
    followUpsTitle: "المتابعات",
    myTasksTitle: "مهامي",
    pipelineOverview: "نظرة عامة على خط الأنابيب",
    recentActivity: "النشاط الأخير",
    recentOpportunities: "أحدث الفرص",
    allCaughtUp: "كل شيء على ما يرام — لا متابعات مستحقة.",
    noOpenTasks: "لا توجد مهام مفتوحة. عمل رائع.",
    noActivity: "لا يوجد نشاط حديث بعد.",
    overdue: "متأخرة",
    dueToday: "مستحقة اليوم",
    viewAll: "عرض الكل",
    totalLabel: "الإجمالي",
    ofPipeline: "من خط الأنابيب",
    newLead: "عميل محتمل جديد",
    newOpportunity: "فرصة جديدة",
    newTask: "مهمة جديدة",

    periodMonth: "هذا الشهر",
    periodQuarter: "هذا الربع",
    periodYear: "هذه السنة",
    periodAll: "كل الفترات",
    periodCustom: "مخصص",
    customRange: "نطاق مخصص",
    apply: "تطبيق",
    exportLabel: "تصدير",

    vsPrevMonth: "مقارنة بالشهر الماضي",
    vsPrevQuarter: "مقارنة بالربع الماضي",
    vsPrevYear: "مقارنة بالسنة الماضية",
    vsPrevPeriod: "مقارنة بالفترة السابقة",
    deltaNew: "جديد",

    tabOverview: "نظرة عامة",
    tabPipeline: "خط الأنابيب",
    tabLeads: "العملاء المحتملون",
    tabTeam: "الفريق",

    revenueTrend: "اتجاه الإيرادات",
    newLeadsTrend: "اتجاه العملاء المحتملين الجدد",
    pipelineCreated: "خط الأنابيب المُنشأ",
    forecastByMonth: "التوقعات حسب شهر الإغلاق",
    lostReasons: "أسباب الخسارة",
    activityMix: "مزيج الأنشطة",
    repPerformance: "أداء المندوبين",
    leaderboard: "لوحة المتصدرين",
    quotaAttainment: "تحقيق الحصص",
    wonVsLost: "المكتسب مقابل الخاسر",
    trailing12m: "آخر 12 شهرًا",
    trailing6m: "آخر 6 أشهر",

    avgDealSize: "متوسط حجم الصفقة",
    salesCycle: "دورة المبيعات",
    daysUnit: "يوم",
    newLeads: "عملاء محتملون جدد",
    wonInPeriod: "المكتسب",
    openPipeline: "خط الأنابيب المفتوح",

    forecastOverdue: "متأخر",
    forecastLater: "لاحقًا",
    rawPipeline: "خط الأنابيب",
    weightedLabel: "مرجح",

    repName: "المندوب",
    repPipeline: "خط الأنابيب",
    repWon: "المكتسب",
    repDeals: "الصفقات",
    repLeads: "العملاء المحتملون",
    repActivities: "الأنشطة",
    yourPerformance: "أداؤك",

    unspecified: "غير محدد",
    valueLabel: "القيمة",
    shareOfTotal: "من الإجمالي",
    reportsDescription: "تحليلات خط الأنابيب والتحويل والفوز/الخسارة.",
};

const reportStrings: Record<Locale, ReportStrings> = { en, ar };

/** Server-side resolver (server components pass the active locale). */
export function getReportStrings(locale: Locale): ReportStrings {
  return reportStrings[locale];
}

/** Client hook for chart widgets. */
export function useReportStrings(): ReportStrings {
  return reportStrings[useLocale()];
}
