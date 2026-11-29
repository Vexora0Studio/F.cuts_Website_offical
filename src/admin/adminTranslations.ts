import { Language } from '../types';
import { OrderStatus, ProjectPriority, ProjectStatus, ProjectType, StaffRole } from '../types/admin';

export interface AdminTranslations {
  brandTitle: string;
  brandSubtitle: string;
  backToPublic: string;
  searchTrigger: string;
  searchPlaceholder: string;
  noResults: string;
  notificationsTitle: string;
  markAllRead: string;
  noNotifications: string;
  lightMode: string;
  darkMode: string;
  signOut: string;
  confirmAction: string;
  cancel: string;
  save: string;
  create: string;
  edit: string;
  delete: string;
  exportCsv: string;
  exportJson: string;
  loading: string;
  auth: {
    gateTitle: string;
    gateSubtitle: string;
    signInGoogle: string;
    signingIn: string;
    revokedBanner: string;
    unauthorizedTitle: string;
    unauthorizedDesc: string;
    signedInAs: string;
    passcodeTitle: string;
    passcodeDesc: string;
    passcodeLabel: string;
    verifyBtn: string;
  };
  sections: {
    overview: string;
    analytics: string;
    crm: string;
    projects: string;
    orders: string;
    portfolio: string;
    services: string;
    ai: string;
    team: string;
    comms: string;
    security: string;
    backups: string;
    settings: string;
  };
  roles: Record<StaffRole, string>;
  projectTypes: Record<ProjectType, string>;
  projectStatuses: Record<ProjectStatus, string>;
  priorities: Record<ProjectPriority, string>;
  orderStatuses: Record<OrderStatus, string>;
  overview: {
    welcome: string;
    superAdminBadge: string;
    healthTitle: string;
    firestoreStatus: string;
    online: string;
    offline: string;
    latency: string;
    activeSession: string;
    quickActions: string;
    seedBtn: string;
    recentAudit: string;
    kpiClients: string;
    kpiProjects: string;
    kpiOrders: string;
    kpiMessages: string;
    activeWorkload: string;
    liveSynced: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    timeframe: string;
    daily: string;
    weekly: string;
    monthly: string;
    yearly: string;
    comparisonLabel: string;
    projectsByStatus: string;
    ordersByStatus: string;
    activityTrend: string;
    revenueFromOrders: string;
    completionRate: string;
    visitorTelemetryTitle: string;
    visitorTelemetryEmpty: string;
  };
  crm: {
    title: string;
    addClient: string;
    searchPlaceholder: string;
    allStatuses: string;
    fullName: string;
    email: string;
    phone: string;
    company: string;
    status: string;
    manager: string;
    notes: string;
    attachments: string;
    timeline: string;
    addActivity: string;
    deleteConfirm: string;
    empty: string;
  };
  projects: {
    title: string;
    addProject: string;
    kanbanView: string;
    tableView: string;
    projectTitle: string;
    client: string;
    type: string;
    status: string;
    priority: string;
    editor: string;
    deadline: string;
    progress: string;
    deliverableUrl: string;
    references: string;
    milestones: string;
    comments: string;
    requestRevision: string;
    addComment: string;
    deleteConfirm: string;
    empty: string;
  };
  orders: {
    title: string;
    addOrder: string;
    orderNumber: string;
    clientName: string;
    requestedService: string;
    budget: string;
    status: string;
    assignedTo: string;
    internalNotes: string;
    accept: string;
    reject: string;
    requestInfo: string;
    convertToProject: string;
    convertedBadge: string;
    deleteConfirm: string;
    empty: string;
  };
  portfolio: {
    title: string;
    addItem: string;
    titleAr: string;
    titleEn: string;
    category: string;
    videoUrl: string;
    thumbnailUrl: string;
    duration: string;
    tools: string;
    published: string;
    featured: string;
    scheduledAt: string;
    preview: string;
    deleteConfirm: string;
  };
  services: {
    title: string;
    addService: string;
    price: string;
    promoPrice: string;
    currency: string;
    deliveryEstimate: string;
    packageTier: string;
    enabled: string;
    featured: string;
    deleteConfirm: string;
  };
  ai: {
    title: string;
    subtitle: string;
    providerName: string;
    modelId: string;
    tokenLimit: string;
    proxyEndpoint: string;
    notes: string;
    statusLabel: string;
    keyNotice: string;
    testProxyBtn: string;
    logsTitle: string;
    noLogs: string;
  };
  team: {
    title: string;
    inviteStaff: string;
    fullName: string;
    email: string;
    role: string;
    active: string;
    pendingInvites: string;
    activeDirectory: string;
    permissionMatrix: string;
    workload: string;
  };
  comms: {
    title: string;
    newMessage: string;
    sendNotification: string;
    subject: string;
    body: string;
    channel: string;
    status: string;
    sender: string;
    empty: string;
  };
  security: {
    title: string;
    sessionsTitle: string;
    revokeSession: string;
    revokeConfirm: string;
    auditTitle: string;
    severityFilter: string;
    noSessions: string;
    noAudit: string;
  };
  backups: {
    title: string;
    createBackup: string;
    labelPlaceholder: string;
    checksum: string;
    size: string;
    verifyChecksum: string;
    restoreBackup: string;
    restoreConfirmTitle: string;
    restoreConfirmBody: string;
    empty: string;
  };
  settings: {
    title: string;
    brandName: string;
    siteTitleAr: string;
    siteTitleEn: string;
    siteDescAr: string;
    siteDescEn: string;
    email: string;
    phone: string;
    whatsapp: string;
    instagram: string;
    tiktok: string;
    maintenanceMode: string;
    maintenanceWarn: string;
    seoKeywords: string;
    analyticsId: string;
    savedNotice: string;
  };
}

export const adminTranslations: Record<Language, AdminTranslations> = {
  ar: {
    brandTitle: 'F.CUTS ENTERPRISE',
    brandSubtitle: 'لوحة التحكم التنفيذية V3.0',
    backToPublic: 'عرض الموقع العام',
    searchTrigger: 'بحث سريع...',
    searchPlaceholder: 'ابحث في العملاء، المشاريع، الطلبات، الخدمات، الأعمال، الفريق...',
    noResults: 'لا توجد نتائج مطابقة',
    notificationsTitle: 'مركز الإشعارات',
    markAllRead: 'تعليم الكل كمقروء',
    noNotifications: 'لا توجد إشعارات حالياً',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    signOut: 'تسجيل الخروج',
    confirmAction: 'تأكيد الإجراء',
    cancel: 'إلغاء',
    save: 'حفظ التغييرات',
    create: 'إنشاء',
    edit: 'تعديل',
    delete: 'حذف',
    exportCsv: 'تصدير CSV',
    exportJson: 'تصدير JSON',
    loading: 'جاري التحميل...',
    auth: {
      gateTitle: 'بوابة إدارة F.CUTS المحمية',
      gateSubtitle: 'التحقق الإلزامي عبر حساب Google المصرّح به وقواعد الصلاحيات (RBAC) في Firestore.',
      signInGoogle: 'تسجيل الدخول بحساب Google المعتمد',
      signingIn: 'جاري التحقق من الجلسة...',
      revokedBanner: 'تم إنهاء جلستك من مركز الأمان. يرجى تسجيل الدخول مجدداً.',
      unauthorizedTitle: 'وصول غير مصرح به',
      unauthorizedDesc: 'هذا الحساب غير مسجل في قائمة الإدارة أو فريق العمل. تواصل مع المشرف الأعلى لإضافتك.',
      signedInAs: 'الحساب المتصل:',
      passcodeTitle: 'التحقق الإضافي من الخادم',
      passcodeDesc: 'تأكد من صحة رمز التحقق الإداري عبر خادم التحقق الخارجي.',
      passcodeLabel: 'رمز التحقق',
      verifyBtn: 'تأكيد الدخول',
    },
    sections: {
      overview: 'مركز القيادة العام',
      analytics: 'التحليلات المتقدمة',
      crm: 'إدارة العملاء (CRM)',
      projects: 'إدارة المشاريع',
      orders: 'الطلبات الذكية',
      portfolio: 'معرض الأعمال (CMS)',
      services: 'الخدمات والأسعار',
      ai: 'مركز قيادة الذكاء الاصطناعي',
      team: 'الفريق والصلاحيات',
      comms: 'مركز التواصل',
      security: 'الأمان وسجل التدقيق',
      backups: 'النسخ الاحتياطي والاستعادة',
      settings: 'إعدادات الموقع العامة',
    },
    roles: {
      super_admin: 'المشرف الأعلى (Super Admin)',
      administrator: 'مدير النظام',
      project_manager: 'مدير مشاريع',
      video_editor: 'مونتير فيديو',
      motion_designer: 'مصمم موشن جرافيك',
      content_manager: 'مدير محتوى',
      customer_support: 'دعم العملاء',
      viewer: 'مشاهد فقط',
    },
    projectTypes: {
      video_editing: 'مونتاج فيديو',
      reels_shorts: 'ريلز وشورتس',
      youtube_videos: 'فيديوهات يوتيوب',
      motion_graphics: 'موشن جرافيك',
      '3d_animation': 'تحريك ثلاثي الأبعاد 3D',
      visual_effects: 'مؤثرات بصرية VFX',
      color_grading: 'تصحيح ألوان',
      ai_video_production: 'إنتاج فيديو بالذكاء الاصطناعي',
      social_media_content: 'محتوى سوشيال ميديا',
      custom_creative: 'إنتاج إبداعي مخصص',
    },
    projectStatuses: {
      new: 'جديد',
      pending: 'قيد الانتظار',
      in_progress: 'قيد التنفيذ',
      editing: 'في المونتاج',
      under_review: 'تحت المراجعة',
      revision_requested: 'مطلوب تعديل',
      approved: 'معتمد',
      completed: 'مكتمل',
      cancelled: 'ملغي',
    },
    priorities: {
      low: 'منخفضة',
      medium: 'متوسطة',
      high: 'عالية',
      urgent: 'عاجل جداً',
    },
    orderStatuses: {
      new: 'طلب جديد',
      pending: 'قيد الانتظار',
      accepted: 'مقبول',
      rejected: 'مرفوض',
      info_requested: 'مطلوب معلومات',
      converted: 'تم التحويل لمشروع',
      cancelled: 'ملغي',
    },
    overview: {
      welcome: 'مركز تحكم المشرف الأعلى',
      superAdminBadge: 'SUPER ADMIN VERIFIED',
      healthTitle: 'صحة النظام والاتصال',
      firestoreStatus: 'حالة قاعدة البيانات (Firestore)',
      online: 'متصل ويعمل',
      offline: 'غير متصل',
      latency: 'زمن الاستجابة',
      activeSession: 'الجلسة الحالية النشطة',
      quickActions: 'إجراءات تنفيذية سريعة',
      seedBtn: 'مزامنة البيانات الافتراضية',
      recentAudit: 'أحدث أحداث الأمان والتدقيق',
      kpiClients: 'إجمالي العملاء',
      kpiProjects: 'المشاريع النشطة',
      kpiOrders: 'الطلبات المسجلة',
      kpiMessages: 'الرسائل غير المقروءة',
      activeWorkload: 'العمليات الحية للاستوديو',
      liveSynced: 'متزامن لحظياً مع الموقع العام',
    },
    analytics: {
      title: 'لوحة التحليلات والتقارير الحقيقية',
      subtitle: 'إحصائيات محسوبة مباشرة من سجلات Firestore الحقيقية بدون بيانات وهمية.',
      timeframe: 'النطاق الزمني',
      daily: 'يومي',
      weekly: 'أسبوعي',
      monthly: 'شهري',
      yearly: 'سنوي',
      comparisonLabel: 'مقارنة الفترة الحالية بالسابقة',
      projectsByStatus: 'توزيع المشاريع حسب الحالة',
      ordersByStatus: 'توزيع الطلبات حسب الحالة',
      activityTrend: 'اتجاه النشاط الفعلي (المشاريع والطلبات)',
      revenueFromOrders: 'قيمة الطلبات المسجلة (Accepted / Converted)',
      completionRate: 'معدل إتمام المشاريع',
      visitorTelemetryTitle: 'بيانات الزيارات والتحويل (GA4)',
      visitorTelemetryEmpty:
        'لم يتم ربط معرف Google Analytics (GA4) أو خادم تحليلات خارجي بعد. أضف معرف القياس في إعدادات الموقع لعرض بيانات الزوار الحقيقية.',
    },
    crm: {
      title: 'إدارة علاقات العملاء (CRM)',
      addClient: 'إضافة عميل جديد',
      searchPlaceholder: 'ابحث بالاسم، البريد، الشركة...',
      allStatuses: 'جميع الحالات',
      fullName: 'الاسم الكامل',
      email: 'البريد الإلكتروني',
      phone: 'رقم الهاتف',
      company: 'الشركة / القناة',
      status: 'تصنيف العميل',
      manager: 'مدير الحساب المسؤول',
      notes: 'ملاحظات العميل',
      attachments: 'روابط المرفقات (رابط في كل سطر)',
      timeline: 'سجل النشاط والتواصل',
      addActivity: 'إضافة نشاط',
      deleteConfirm: 'هل أنت متأكد من حذف ملف العميل نهائياً؟',
      empty: 'لا يوجد عملاء مسجلون بعد. أضف أول عميل لبدء المتابعة.',
    },
    projects: {
      title: 'نظام التحكم في المشاريع الإبداعية',
      addProject: 'مشروع جديد',
      kanbanView: 'لوحة Kanban',
      tableView: 'جدول تفصيلي',
      projectTitle: 'عنوان المشروع',
      client: 'العميل',
      type: 'نوع الإنتاج',
      status: 'الحالة',
      priority: 'الأولوية',
      editor: 'المونتير / المصمم المسؤول',
      deadline: 'الموعد النهائي',
      progress: 'نسبة الإنجاز',
      deliverableUrl: 'رابط التسليم النهائي',
      references: 'روابط المراجع والملفات الخام',
      milestones: 'مراحل التسليم (Milestones)',
      comments: 'التعليقات وطلبات التعديل',
      requestRevision: 'تحديد كطلب تعديل (يرفع عداد التعديلات)',
      addComment: 'إرسال تعليق',
      deleteConfirm: 'تأكيد حذف المشروع نهائياً؟',
      empty: 'لا توجد مشاريع مطابقة للتصفية الحالية.',
    },
    orders: {
      title: 'إدارة الطلبات الذكية',
      addOrder: 'تسجيل طلب جديد',
      orderNumber: 'رقم الطلب',
      clientName: 'اسم العميل',
      requestedService: 'الخدمة المطلوبة',
      budget: 'الميزانية التقديرية',
      status: 'حالة الطلب',
      assignedTo: 'المسؤول المعين',
      internalNotes: 'ملاحظات داخلية للفريق',
      accept: 'قبول',
      reject: 'رفض',
      requestInfo: 'طلب معلومات',
      convertToProject: 'تحويل إلى مشروع',
      convertedBadge: 'تم التحويل لمشروع',
      deleteConfirm: 'هل تريد حذف هذا الطلب نهائياً؟',
      empty: 'لا توجد طلبات حالياً.',
    },
    portfolio: {
      title: 'إدارة معرض الأعمال المباشرة (CMS)',
      addItem: 'إضافة عمل جديد',
      titleAr: 'العنوان (عربي)',
      titleEn: 'العنوان (إنجليزي)',
      category: 'التصنيف',
      videoUrl: 'رابط الفيديو',
      thumbnailUrl: 'رابط الصورة أو الرمز المولد',
      duration: 'المدة',
      tools: 'البرامج المستخدمة (مفصولة بفاصلة)',
      published: 'منشور على الموقع العام',
      featured: 'عمل مميز',
      scheduledAt: 'تاريخ جدولة النشر (اختياري)',
      preview: 'معاينة حية',
      deleteConfirm: 'سيتم حذف هذا العمل وإزالته من الموقع العام فوراً. هل تتابع؟',
    },
    services: {
      title: 'إدارة الخدمات والباقات والأسعار',
      addService: 'إضافة خدمة جديدة',
      price: 'السعر الأساسي',
      promoPrice: 'سعر العرض (اختياري)',
      currency: 'العملة',
      deliveryEstimate: 'مدة التنفيذ المتوقعة',
      packageTier: 'فئة الباقة',
      enabled: 'مفعّلة في الموقع العام',
      featured: 'خدمة رئيسية مميزة',
      deleteConfirm: 'حذف هذه الخدمة نهائياً من قاعدة البيانات؟',
    },
    ai: {
      title: 'مركز قيادة الذكاء الاصطناعي',
      subtitle: 'إدارة إعدادات النماذج وحدود الاستهلاك وسجلات التشغيل بأمان تام.',
      providerName: 'اسم المزود',
      modelId: 'معرّف النموذج',
      tokenLimit: 'الحد الشهري للتوكنز',
      proxyEndpoint: 'رابط الخادم الوسيط (Backend Proxy URL)',
      notes: 'ملاحظات تشغيلية',
      statusLabel: 'حالة التكوين',
      keyNotice:
        'تنبيه أمني: لا يتم تخزين مفاتيح API السرية في المتصفح أو قاعدة البيانات نهائياً. يتم تنفيذ طلبات الذكاء الاصطناعي فقط عبر خادم وسيط آمن.',
      testProxyBtn: 'اختبار الاتصال بالخادم الوسيط',
      logsTitle: 'سجل عمليات الذكاء الاصطناعي',
      noLogs: 'لا توجد عمليات مسجلة حتى الآن.',
    },
    team: {
      title: 'إدارة الفريق والصلاحيات (8 أدوار RBAC)',
      inviteStaff: 'دعوة / إضافة عضو فريق',
      fullName: 'الاسم الكامل',
      email: 'بريد Google الموثق',
      role: 'الدور الوظيفي',
      active: 'نشط',
      pendingInvites: 'الدعوات المعلقة والمفعّلة بالبريد',
      activeDirectory: 'دليل الأعضاء المسجلين',
      permissionMatrix: 'مصفوفة الصلاحيات الكاملة',
      workload: 'المشاريع المسندة',
    },
    comms: {
      title: 'مركز التواصل والإشعارات',
      newMessage: 'إنشاء رسالة / تذكرة',
      sendNotification: 'إرسال إشعار عام للفريق',
      subject: 'الموضوع',
      body: 'المحتوى',
      channel: 'القناة',
      status: 'الحالة',
      sender: 'المرسل',
      empty: 'لا توجد رسائل أو تذاكر في هذه القناة.',
    },
    security: {
      title: 'مركز الأمان والتدقيق والمراقبة',
      sessionsTitle: 'الجلسات النشطة وسجل الوصول',
      revokeSession: 'إبطال الجلسة فوراً',
      revokeConfirm: 'هل تريد إبطال هذه الجلسة وطرد المستخدم فوراً؟',
      auditTitle: 'سجل التدقيق غير القابل للتعديل (Immutable Audit Log)',
      severityFilter: 'تصفية حسب الخطورة',
      noSessions: 'لا توجد جلسات مسجلة.',
      noAudit: 'لا توجد أحداث تدقيق مطابقة.',
    },
    backups: {
      title: 'النسخ الاحتياطي واستعادة البيانات (SHA-256)',
      createBackup: 'إنشاء نسخة احتياطية موثقة',
      labelPlaceholder: 'اسم النسخة (مثال: قبل تحديث الأسعار)',
      checksum: 'بصمة التحقق SHA-256',
      size: 'الحجم',
      verifyChecksum: 'فحص سلامة البصمة',
      restoreBackup: 'استعادة هذه النسخة',
      restoreConfirmTitle: 'تأكيد حرج: استعادة النسخة الاحتياطية',
      restoreConfirmBody:
        'سيتم استرجاع بيانات العملاء والمشاريع والطلبات والخدمات والأعمال والإعدادات من هذه اللقطة الموثقة. هذا الإجراء متاح فقط للمشرف الأعلى.',
      empty: 'لا توجد نسخ احتياطية محفوظة بعد.',
    },
    settings: {
      title: 'إعدادات الموقع العامة المتزامنة',
      brandName: 'اسم العلامة التجارية',
      siteTitleAr: 'عنوان الموقع (عربي)',
      siteTitleEn: 'عنوان الموقع (إنجليزي)',
      siteDescAr: 'وصف الموقع SEO (عربي)',
      siteDescEn: 'وصف الموقع SEO (إنجليزي)',
      email: 'البريد الرسمي',
      phone: 'رقم الهاتف',
      whatsapp: 'رقم واتساب (بصيغة دولية)',
      instagram: 'رابط إنستغرام',
      tiktok: 'رابط تيك توك',
      maintenanceMode: 'تفعيل وضع الصيانة للموقع العام',
      maintenanceWarn: 'عند التفعيل، يظهر للزوار إشعار الصيانة بينما يبقى المشرفون قادرين على العمل.',
      seoKeywords: 'الكلمات المفتاحية (SEO)',
      analyticsId: 'معرف Google Analytics (اختياري)',
      savedNotice: 'تم حفظ الإعدادات ومزامنتها مع الموقع العام فوراً.',
    },
  },
  en: {
    brandTitle: 'F.CUTS ENTERPRISE',
    brandSubtitle: 'Executive Control Platform V3.0',
    backToPublic: 'View Public Site',
    searchTrigger: 'Quick search...',
    searchPlaceholder: 'Search clients, projects, orders, services, portfolio, team...',
    noResults: 'No matching results found',
    notificationsTitle: 'Notification Center',
    markAllRead: 'Mark all read',
    noNotifications: 'No notifications yet',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    signOut: 'Sign Out',
    confirmAction: 'Confirm Action',
    cancel: 'Cancel',
    save: 'Save Changes',
    create: 'Create',
    edit: 'Edit',
    delete: 'Delete',
    exportCsv: 'Export CSV',
    exportJson: 'Export JSON',
    loading: 'Loading...',
    auth: {
      gateTitle: 'F.CUTS Protected Admin Gate',
      gateSubtitle: 'Server-verified Google Sign-In enforced by Firestore RBAC security rules.',
      signInGoogle: 'Sign in with Authorized Google Account',
      signingIn: 'Verifying authorization...',
      revokedBanner: 'Your session was revoked from the Security Center. Please sign in again.',
      unauthorizedTitle: 'Unauthorized Account',
      unauthorizedDesc: 'This Google account is not in the active admins or staff directory. Contact the Super Admin for an invite.',
      signedInAs: 'Signed in as:',
      passcodeTitle: 'External Server Verification',
      passcodeDesc: 'Verify your administrative passcode with the configured backend endpoint.',
      passcodeLabel: 'Verification Passcode',
      verifyBtn: 'Verify Access',
    },
    sections: {
      overview: 'Control Center',
      analytics: 'Analytics',
      crm: 'CRM Clients',
      projects: 'Projects',
      orders: 'Smart Orders',
      portfolio: 'Portfolio CMS',
      services: 'Services & Pricing',
      ai: 'AI Command',
      team: 'Team & RBAC',
      comms: 'Communication',
      security: 'Security & Audit',
      backups: 'Backups & Recovery',
      settings: 'Site Settings',
    },
    roles: {
      super_admin: 'Super Admin',
      administrator: 'Administrator',
      project_manager: 'Project Manager',
      video_editor: 'Video Editor',
      motion_designer: 'Motion Designer',
      content_manager: 'Content Manager',
      customer_support: 'Customer Support',
      viewer: 'Viewer',
    },
    projectTypes: {
      video_editing: 'Video Editing',
      reels_shorts: 'Reels & Shorts',
      youtube_videos: 'YouTube Videos',
      motion_graphics: 'Motion Graphics',
      '3d_animation': '3D Animation',
      visual_effects: 'Visual Effects',
      color_grading: 'Color Grading',
      ai_video_production: 'AI Video Production',
      social_media_content: 'Social Media Content',
      custom_creative: 'Custom Creative Production',
    },
    projectStatuses: {
      new: 'New',
      pending: 'Pending',
      in_progress: 'In Progress',
      editing: 'Editing',
      under_review: 'Under Review',
      revision_requested: 'Revision Requested',
      approved: 'Approved',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
    priorities: {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      urgent: 'Urgent',
    },
    orderStatuses: {
      new: 'New',
      pending: 'Pending',
      accepted: 'Accepted',
      rejected: 'Rejected',
      info_requested: 'Info Requested',
      converted: 'Converted to Project',
      cancelled: 'Cancelled',
    },
    overview: {
      welcome: 'Super Admin Command Center',
      superAdminBadge: 'SUPER ADMIN VERIFIED',
      healthTitle: 'System & Database Health',
      firestoreStatus: 'Firestore Connectivity',
      online: 'Connected',
      offline: 'Offline',
      latency: 'Roundtrip Latency',
      activeSession: 'Active Session ID',
      quickActions: 'Quick Executive Actions',
      seedBtn: 'Sync Default Studio Catalog',
      recentAudit: 'Recent Security & Audit Events',
      kpiClients: 'Total Clients',
      kpiProjects: 'Active Projects',
      kpiOrders: 'Total Orders',
      kpiMessages: 'Unread Messages',
      activeWorkload: 'Live Production Pipeline',
      liveSynced: 'Live-synced with public site',
    },
    analytics: {
      title: 'Real-Time Studio Analytics',
      subtitle: 'Metrics computed strictly from live Firestore collections — zero synthetic figures.',
      timeframe: 'Timeframe',
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
      yearly: 'Yearly',
      comparisonLabel: 'Current vs Previous Period',
      projectsByStatus: 'Projects by Status',
      ordersByStatus: 'Orders by Status',
      activityTrend: 'Production Activity Trend (Projects & Orders)',
      revenueFromOrders: 'Booked Order Value (Accepted / Converted)',
      completionRate: 'Project Completion Rate',
      visitorTelemetryTitle: 'Visitor & Conversion Telemetry (GA4)',
      visitorTelemetryEmpty:
        'No external Google Analytics (GA4) or traffic telemetry endpoint is connected. Configure your Measurement ID in Site Settings to track real traffic.',
    },
    crm: {
      title: 'Client Relationship Management (CRM)',
      addClient: 'New Client',
      searchPlaceholder: 'Search by name, email, company...',
      allStatuses: 'All Statuses',
      fullName: 'Full Name',
      email: 'Email',
      phone: 'Phone',
      company: 'Company / Channel',
      status: 'Status',
      manager: 'Account Manager',
      notes: 'Client Notes',
      attachments: 'Attachment URLs (one per line)',
      timeline: 'Activity Timeline',
      addActivity: 'Log Activity',
      deleteConfirm: 'Permanently delete this client profile?',
      empty: 'No clients registered yet. Add your first client to start tracking.',
    },
    projects: {
      title: 'Production Project Control System',
      addProject: 'New Project',
      kanbanView: 'Kanban Board',
      tableView: 'Data Table',
      projectTitle: 'Project Title',
      client: 'Client',
      type: 'Project Type',
      status: 'Status',
      priority: 'Priority',
      editor: 'Assigned Editor / Designer',
      deadline: 'Deadline',
      progress: 'Progress',
      deliverableUrl: 'Final Deliverable URL',
      references: 'Reference Links (one per line)',
      milestones: 'Milestones',
      comments: 'Comments & Revision Requests',
      requestRevision: 'Flag as Revision Request (increments revision counter)',
      addComment: 'Post Comment',
      deleteConfirm: 'Permanently delete this project?',
      empty: 'No projects match your current filter.',
    },
    orders: {
      title: 'Smart Order Management',
      addOrder: 'New Order',
      orderNumber: 'Order #',
      clientName: 'Client Name',
      requestedService: 'Requested Service',
      budget: 'Estimated Budget',
      status: 'Status',
      assignedTo: 'Assigned Staff',
      internalNotes: 'Internal Notes',
      accept: 'Accept',
      reject: 'Reject',
      requestInfo: 'Request Info',
      convertToProject: 'Convert to Project',
      convertedBadge: 'Converted',
      deleteConfirm: 'Permanently delete this order?',
      empty: 'No orders recorded yet.',
    },
    portfolio: {
      title: 'Live Portfolio CMS',
      addItem: 'Add Portfolio Work',
      titleAr: 'Title (Arabic)',
      titleEn: 'Title (English)',
      category: 'Category',
      videoUrl: 'Video URL',
      thumbnailUrl: 'Thumbnail URL or Procedural Key',
      duration: 'Duration',
      tools: 'Software Used (comma-separated)',
      published: 'Published on Public Site',
      featured: 'Featured Work',
      scheduledAt: 'Scheduled Publish Date (optional)',
      preview: 'Live Preview',
      deleteConfirm: 'Delete this portfolio item and remove it from the public site?',
    },
    services: {
      title: 'Services & Dynamic Pricing',
      addService: 'Add Service',
      price: 'Regular Price',
      promoPrice: 'Promo Price (optional)',
      currency: 'Currency',
      deliveryEstimate: 'Delivery Estimate',
      packageTier: 'Package Tier',
      enabled: 'Visible on Public Site',
      featured: 'Featured Lead Service',
      deleteConfirm: 'Permanently delete this service from Firestore?',
    },
    ai: {
      title: 'AI Command Center',
      subtitle: 'Manage model parameters, monthly token caps, and invocation logs safely.',
      providerName: 'Provider Name',
      modelId: 'Model ID',
      tokenLimit: 'Monthly Token Limit',
      proxyEndpoint: 'Backend Proxy Endpoint URL',
      notes: 'Operational Notes',
      statusLabel: 'Configuration Status',
      keyNotice:
        'Security Rule: Private API keys are never stored in the browser or Firestore. AI execution requires a configured backend proxy endpoint.',
      testProxyBtn: 'Test Backend Proxy Connection',
      logsTitle: 'AI Invocation & Error Logs',
      noLogs: 'No AI requests logged yet.',
    },
    team: {
      title: 'Team & 8-Role RBAC Management',
      inviteStaff: 'Invite / Add Staff Member',
      fullName: 'Full Name',
      email: 'Verified Google Email',
      role: 'Assigned Role',
      active: 'Active',
      pendingInvites: 'Email Invitations',
      activeDirectory: 'Active Staff Directory',
      permissionMatrix: 'Role Permission Matrix',
      workload: 'Assigned Projects',
    },
    comms: {
      title: 'Communication Center',
      newMessage: 'New Message / Ticket',
      sendNotification: 'Broadcast Team Notification',
      subject: 'Subject',
      body: 'Message Body',
      channel: 'Channel',
      status: 'Status',
      sender: 'Sender',
      empty: 'No messages in this channel.',
    },
    security: {
      title: 'Security & Audit Center',
      sessionsTitle: 'Active Sessions & Access Control',
      revokeSession: 'Revoke Session',
      revokeConfirm: 'Immediately revoke this session and force sign-out?',
      auditTitle: 'Immutable Audit Logs',
      severityFilter: 'Severity',
      noSessions: 'No tracked sessions found.',
      noAudit: 'No audit events match your filter.',
    },
    backups: {
      title: 'Backup & Disaster Recovery',
      createBackup: 'Create Verified Snapshot',
      labelPlaceholder: 'Snapshot label (e.g., Pre-Pricing Update)',
      checksum: 'SHA-256 Checksum',
      size: 'Payload Size',
      verifyChecksum: 'Verify Integrity',
      restoreBackup: 'Restore Snapshot',
      restoreConfirmTitle: 'Critical Confirmation: Restore Snapshot',
      restoreConfirmBody:
        'This will restore clients, projects, orders, portfolio items, services, messages, AI configs, and site settings from this verified snapshot. Restricted to Super Admin.',
      empty: 'No backups saved yet.',
    },
    settings: {
      title: 'Global Website Settings',
      brandName: 'Brand Name',
      siteTitleAr: 'Site Title (Arabic)',
      siteTitleEn: 'Site Title (English)',
      siteDescAr: 'SEO Description (Arabic)',
      siteDescEn: 'SEO Description (English)',
      email: 'Official Email',
      phone: 'Phone Number',
      whatsapp: 'WhatsApp Number (international digits)',
      instagram: 'Instagram URL',
      tiktok: 'TikTok URL',
      maintenanceMode: 'Enable Public Site Maintenance Mode',
      maintenanceWarn: 'When enabled, public visitors see a maintenance notice while admins retain access.',
      seoKeywords: 'SEO Keywords',
      analyticsId: 'Google Analytics Measurement ID (optional)',
      savedNotice: 'Settings saved and synchronized live with the public website.',
    },
  },
};
