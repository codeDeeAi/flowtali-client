<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { useI18n } from 'vue-i18n'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import HeroScene from './components/HeroScene.vue'
import PaperCards from './components/PaperCards.vue'
import DesignGallery from './components/DesignGallery.vue'
import { useSeo } from '@/composables/useSeo'
import { useHead } from '@unhead/vue'
import { SubscriptionService, type ISubscriptionPlan } from '@/services/subscription.service'
import { TestimonialService, type ITestimonial } from '@/services/testimonial.service'

const { t, tm, rt } = useI18n()

useSeo({
  title: t('home.seo.title'),
  description: t('home.seo.description'),
  canonical: 'https://flowtali.com/',
  localePath: '/',
})

// JSON-LD structured data for search engines + AI crawlers
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Flowtali',
        url: 'https://flowtali.com',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description: 'Complete business document platform for freelancers and small teams: invoices, payment receipts, project tracking, branded letterheads, client management, and team roles.',
        offers: [
          { '@type': 'Offer', price: '0', priceCurrency: 'USD', name: 'Starter' },
          { '@type': 'Offer', price: '10', priceCurrency: 'USD', name: 'Pro', priceSpecification: { billingDuration: 'P1Y' } },
          { '@type': 'Offer', price: '23', priceCurrency: 'USD', name: 'Business', priceSpecification: { billingDuration: 'P1Y' } },
        ],
        featureList: [
          'Real-time invoice preview',
          'One-click PDF export',
          'Payment receipt generation',
          'Project management with linked documents',
          'Custom branding and logo',
          'Multi-currency support',
          'Letterhead generator with 8 templates',
          'Stamp and watermark tools',
          'Client management',
          'Team roles and permissions',
          'Activity timeline per project',
          'File attachments per project',
        ],
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Flowtali',
        url: 'https://flowtali.com',
        logo: 'https://flowtali.com/pwa-512x512.png',
        sameAs: ['https://twitter.com/flowtali'],
      }),
    },
  ],
})

const billing = ref<'monthly' | 'annual'>('annual');
const currency = ref<'NGN' | 'USD'>('USD');
const apiPlans = ref<ISubscriptionPlan[]>([]);
const plansLoading = ref(false);

// Featured flag stays in code; copy comes from i18n (home.pricing.plans.<slug>).
const PLAN_FEATURED: Record<string, boolean> = { starter: false, pro: true, business: false };
type PlanMeta = { desc: string; cta: string; featured: boolean; features: string[] };
const staticPlanData = computed<Record<string, PlanMeta>>(() => {
  const build = (slug: string): PlanMeta => ({
    desc: t(`home.pricing.plans.${slug}.desc`),
    cta: t(`home.pricing.plans.${slug}.cta`),
    featured: PLAN_FEATURED[slug] ?? false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    features: (tm(`home.pricing.plans.${slug}.features`) as any[]).map((f) => rt(f)),
  });
  return { starter: build('starter'), pro: build('pro'), business: build('business') };
});

const annualDiscount = computed(() => {
  const pro = apiPlans.value.find(p => p.slug === 'pro');
  if (!pro) return 20;
  const prices = pro.prices[currency.value];
  if (!prices.monthly) return 0;
  return Math.round((1 - (prices.annual / 12) / prices.monthly) * 100);
});

const displayPlans = computed(() => {
  if (!apiPlans.value.length) return [];
  return apiPlans.value.map(plan => {
    const meta = staticPlanData.value[plan.slug] ?? { desc: plan.description, cta: t('home.pricing.plans.pro.cta'), featured: false, features: [] };
    const prices = plan.prices[currency.value];
    const priceDisplay = billing.value === 'annual' && !plan.is_free ? prices.annual_per_month : prices.monthly_display;
    const billedNote = plan.is_free
      ? t('home.pricing.trialNote')
      : billing.value === 'annual' ? t('home.pricing.billedNote', { amount: prices.annual_display }) : null;
    return { name: plan.name, slug: plan.slug, priceDisplay, billedNote, isFree: plan.is_free, ...meta };
  });
});

onMounted(async () => {
  plansLoading.value = true;
  try {
    const res = await SubscriptionService.getPlans();
    apiPlans.value = res.data.data.plans;
    currency.value = res.data.data.recommended_currency;
  } catch {
    // leave empty — section stays hidden
  } finally {
    plansLoading.value = false;
  }

  try {
    const res = await TestimonialService.list();
    testimonials.value = res.data.data;
  } catch {
    // keep fallback data
  }
});

const testimonials = ref<ITestimonial[]>([]);
const periodOptions = computed(() => [
  { value: 'monthly' as const, label: t('home.pricing.monthly') },
  { value: 'annual' as const, label: annualDiscount.value > 0 ? t('home.pricing.annualSave', { n: annualDiscount.value }) : t('home.pricing.annual') },
])
const currencyOptions = [{ value: 'USD' as const, label: 'USD' }, { value: 'NGN' as const, label: 'NGN' }]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const faqs = computed(() => (tm('home.faq.items') as any[]).map((f) => ({ q: rt(f.q), a: rt(f.a) })));
const MORE = ['remind', 'repeat', 'part', 'team'] as const
const embedCode = `<script src="https://flowtali.com/sdk/flowtali.js"><\/script>

const ft = Flowtali.init('pk_live_…')
ft.mount('#billing', {
  view: 'invoices',
  token,
})`
const filled = computed(() => [
  [t('home.describe.client'), 'Northwind'], [t('home.describe.pages'), '$900.00'],
  [t('home.describe.edits'), '$120.00'], [t('home.describe.due'), t('home.describe.days')],
] as const)
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
</script>

<template>
  <main id="content">
    <section class="desk rounded-b-3xl overflow-hidden">
      <div class="wrap pt-10 pb-16 lg:pt-14 lg:pb-20 grid lg:grid-cols-[1.02fr_1fr] gap-14 lg:gap-10 items-center">
        <div>
          <i18n-t keypath="home.hero.title" tag="h1" class="hero-title" scope="global">
            <template #paid><span class="circled">{{ t('home.hero.paid') }}<svg aria-hidden="true" viewBox="0 0 200 100" preserveAspectRatio="none"><path data-circle pathLength="1" d="M168 18C120 2 40 4 14 38c-20 30 22 54 88 54 62 0 96-22 88-50C184 20 130 8 84 12" /></svg></span></template>
          </i18n-t>
          <p class="mt-7 text-xl leading-normal max-w-[44ch]">{{ t('home.hero.text') }}</p>
          <div class="mt-8 flex flex-wrap gap-3">
            <router-link :to="{ name: 'signup' }" class="on-desk">{{ t('home.hero.create') }}</router-link>
            <a href="#designs" class="on-desk quiet" @click.prevent="scrollTo('designs')">{{ t('home.hero.designs') }}</a>
          </div>
          <p class="mt-5 text-[var(--color-on-desk-muted)]">{{ t('home.hero.free') }}</p>
        </div>
        <HeroScene />
      </div>
    </section>

    <section id="documents" class="wrap section">
      <h2 class="section-title max-w-[18ch]">{{ t('home.papers.title') }}</h2>
      <p class="section-text">{{ t('home.papers.text') }}</p>
      <PaperCards class="mt-10" />
    </section>

    <DesignGallery id="designs" />

    <section class="wrap section">
      <div class="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <h2 class="section-title">{{ t('home.describe.title') }}</h2>
          <p class="section-text">{{ t('home.describe.text') }}</p>
          <p class="mt-4 text-gray-700">{{ t('home.describe.key') }}</p>
        </div>
        <div class="rounded-3xl bg-[var(--color-nudge)] p-4 sm:p-6">
          <p class="desk rounded-xl rounded-br-xs p-5 text-xl leading-snug ml-6 sm:ml-12">{{ t('home.describe.said') }}</p>
          <dl class="mt-4 rounded-xl bg-gray-100 p-6 grid gap-3 text-lg">
            <div v-for="[a, b] in filled" :key="a" class="flex justify-between gap-4"><dt>{{ a }}</dt><dd class="font-semibold tabular-nums">{{ b }}</dd></div>
            <div class="flex justify-between items-baseline gap-4 pt-3 border-t-2 border-gray-1000"><dt class="font-bold">{{ t('home.scene.total') }}</dt><dd class="text-3xl font-extrabold tracking-tight tabular-nums">$1,020.00</dd></div>
          </dl>
        </div>
      </div>
    </section>

    <section class="wrap pb-24">
      <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">{{ t('home.more.title') }}</h2>
      <dl class="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-8">
        <div v-for="k in MORE" :key="k"><dt class="text-xl font-bold">{{ t(`home.more.${k}.title`) }}</dt><dd class="mt-1.5 text-gray-700 text-lg leading-normal">{{ t(`home.more.${k}.text`) }}</dd></div>
      </dl>
    </section>

    <section v-if="plansLoading || displayPlans.length" id="pricing" class="wrap pb-24 scroll-mt-24">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 class="section-title">{{ t('home.pricing.heading') }}</h2>
          <p class="section-text">{{ t('home.pricing.text') }}</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <SegmentedChoice v-model="billing" :options="periodOptions" :label="t('home.pricing.period')" />
          <SegmentedChoice v-model="currency" :options="currencyOptions" :label="t('home.pricing.currency')" />
        </div>
      </div>
      <div class="mt-10 grid lg:grid-cols-3 gap-5">
        <template v-if="plansLoading"><div v-for="i in 3" :key="i" class="h-[420px] rounded-xl bg-gray-200 animate-pulse" /></template>
        <article v-for="plan in displayPlans" v-else :key="plan.slug" :class="['rounded-xl p-7 flex flex-col gap-6', plan.featured ? 'desk' : 'bg-bg-200']">
          <div>
            <h3 class="text-2xl font-extrabold">{{ plan.name }}</h3>
            <p :class="plan.featured ? 'text-[var(--color-on-desk-muted)]' : 'text-gray-900'">{{ plan.desc }}</p>
            <p class="mt-5 text-5xl font-extrabold tracking-tighter tabular-nums">{{ plan.priceDisplay }}<span v-if="!plan.isFree" class="text-lg font-semibold tracking-normal">{{ t('home.pricing.perMonth') }}</span></p>
            <p :class="['mt-1 min-h-6', plan.featured ? 'text-[var(--color-on-desk-muted)]' : 'text-gray-900']">{{ plan.billedNote }}</p>
          </div>
          <ul class="grid gap-2.5 content-start flex-1">
            <li v-for="f in plan.features" :key="f" class="flex gap-2.5"><Icon icon="lucide:check" class="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />{{ f }}</li>
          </ul>
          <router-link :to="{ name: 'signup' }" :class="plan.featured ? 'on-desk' : 'btn-ghost w-full'">{{ plan.cta }}</router-link>
        </article>
      </div>
    </section>

    <section v-if="testimonials.length" class="wrap pb-24">
      <h2 class="section-title">{{ t('home.testimonials.heading') }}</h2>
      <div class="mt-10 columns-1 md:columns-2 gap-12">
        <figure v-for="x in testimonials" :key="x.id" class="mb-10 break-inside-avoid">
          <blockquote class="text-2xl leading-snug font-semibold tracking-tight">“{{ x.content }}”</blockquote>
          <figcaption class="mt-3 text-gray-700">{{ x.author_name }}<template v-if="x.author_role">, {{ x.author_role }}</template></figcaption>
        </figure>
      </div>
    </section>

    <section class="px-3 sm:px-4">
      <div class="rounded-3xl bg-bg-200">
        <div class="wrap py-16 lg:py-20 grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-14 items-center">
          <div>
            <h2 class="section-title">{{ t('home.embed.title') }}</h2>
            <p class="section-text">{{ t('home.embed.text') }}</p>
            <router-link :to="{ name: 'docs.embed' }" class="btn-primary mt-7">{{ t('home.embed.docs') }}</router-link>
          </div>
          <pre class="desk rounded-xl p-6 overflow-x-auto font-mono text-[14px] leading-7 min-w-0"><code>{{ embedCode }}</code></pre>
        </div>
      </div>
    </section>

    <section id="faq" class="wrap section grid lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16 scroll-mt-16">
      <h2 class="section-title">{{ t('home.faq.heading') }}</h2>
      <div class="grid gap-2">
        <details v-for="(f, i) in faqs" :key="i" name="faq" class="faq rounded-lg bg-gray-200">
          <summary class="flex items-center justify-between gap-4 px-5 py-4 text-lg font-bold">{{ f.q }}<Icon icon="lucide:plus" class="w-5 h-5 shrink-0" aria-hidden="true" /></summary>
          <p class="px-5 pb-5 max-w-[65ch] text-gray-900 leading-relaxed">{{ f.a }}</p>
        </details>
      </div>
    </section>
  </main>
</template>

<style scoped>
.section { padding-block: clamp(64px, 8vw, 104px); scroll-margin-top: 32px; }
.hero-title { font-size: clamp(44px, 6.1vw, 84px); line-height: 1; letter-spacing: -0.045em; font-weight: 800; text-wrap: balance; }
.circled { position: relative; display: inline-block; white-space: nowrap; }
.circled svg { position: absolute; left: -10%; top: -8%; width: 120%; height: 112%; overflow: visible; }
.circled path { fill: none; stroke: var(--color-green-money, #00c853); stroke-width: 5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.faq summary { list-style: none; border-radius: inherit; }
.faq summary::-webkit-details-marker { display: none; }
.faq summary svg { transition: transform 0.2s; }
.faq[open] summary svg { transform: rotate(45deg); }
</style>
