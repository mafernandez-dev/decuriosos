/* =========================================================
   i18n.js — VERSIÓN EN INGLÉS
   1. texts: traducción de la interfaz (espejo de config.texts).
   2. content: traducción de los datos (se fusiona por id).
   3. articles: traducción de cada post (clave = slug).
   El botón EN/ES del header activa este archivo en vivo.
   ========================================================= */
window.QPS_I18N = {
  en: {

    texts: {
      meta: {
        title: 'DeCuriosos — Boundless curiosity.',
        description: 'Fun thought experiments: what if you landed in the medieval era with your phone, if cats could vote, or if the Moon were a disco ball? Fast, absurd, addictive reading.'
      },
      a11y: {
        skip: 'Skip to content',
        menuOpen: 'Open menu',
        menuClose: 'Close menu',
        search: 'Search scenarios',
        email: 'Email address',
        question: 'Your impossible question',
        lang: 'Switch language',
        closeArticle: 'Close article',
        deleteQuestion: 'Delete question',
        rating: 'Rating: 5 out of 5'
      },
      nav: {
        scenarios: 'Scenarios',
        how: 'How it works',
        community: 'Curious data',
        faq: 'FAQ',
        subscribe: 'Subscribe'
      },
      hero: {
        badge: 'Chaos laboratory',
        titleHtml: 'What if the impossible had <span class="hl">epic answers</span>?',
        sub: 'Absurdly well-documented thought experiments for millennials with curiosity, little time and a lot of imagination.',
        ctaExplore: 'Explore scenarios',
        ctaRandom: '🎲 Surprise me',
        searchPlaceholder: 'Search: medieval, cats, Wi-Fi...',
        searchBtn: 'Search',
        filterGroup: 'Filter scenarios by category',
        all: 'All',
        badge1: 'History mode: ON',
        badge2: 'Chaos level: epic'
      },
      app: {
        tabArticles: 'Articles',
        tabDatos: 'Facts',
        tabBuzon: 'Mailbox',
        tabUnete: 'Join',
        tabSettings: 'Settings',
        sheetTitle: 'Settings',
        langLabel: 'Language',
        groupExplore: 'Explore',
        groupLegal: 'Legal'
      },
      categories: {
        historia: 'History',
        animales: 'Animals',
        espacio: 'Space',
        musica: 'Music',
        internet: 'Internet'
      },
      featured: { label: 'Featured episode', cta: 'Read experiment' },
      trust: { lead: 'Perfect for reading on' },
      ads: { label: 'Advertising' },
      problem: {
        title: 'The serious internet doesn’t surprise you anymore',
        sub: 'We know how it starts: you open the browser to “check something quick” and end up reading another forgettable piece that tells you nothing new.',
        nightKicker: 'You, probably',
        nightQuote: '“Just five more minutes...”'
      },
      solution: {
        title: 'The solution: ridiculous questions, epic answers',
        sub: 'We turn impossible doubts into fast stories, with logic, humor and enough facts to win an absurd argument.'
      },
      scenarios: {
        title: 'Featured episodes',
        hint: 'Filter by category or search for your next obsession. Tap a card to read the full experiment.',
        status: 'Showing {v} of {t} scenarios',
        minutes: '{n} min of chaos',
        read: 'Read →',
        emptyTitle: 'No scenario matched your search.',
        emptyHint: 'Try “cats”, “Wi-Fi” or “space”, or clear the filters.',
        emptyBtn: 'Clear filters'
      },
      how: { title: 'How the lab works', sub: 'Three steps. Zero solemnity.' },
      buzon: {
        title: '📮 Chaos mailbox',
        desc: 'Your question is sent to the lab and goes through review before being published. If it passes, it appears in the public queue. We guard it with the seriousness it doesn’t deserve.',
        submit: 'Launch into the lab',
        queue: 'In the queue now',
        empty: 'The queue is empty. The multiverse awaits your first question.',
        placeholder: 'What if...?',
        autoPrefix: 'What if ',
        voteA11y: 'Vote for this question',
        mineTag: 'yours',
        more: 'See the remaining {n} questions',
        less: 'Show fewer',
        rank: 'The multiverse’s most voted',
        sayA11y: 'Hear Chispa',
        say1: 'We’re number #1!',
        say2: 'We can bounce back, don’t give up!',
        say3: 'With your vote we can climb!',
        limitToast: '📮 Weekly quota used: back in {t}.',
        dupToast: '📮 That question already exists in the queue: the multiverse doesn’t accept clones.',
        questionPending: '📮 Question sent to the lab. It will appear in the public queue after approval.',
        cloudSubmitError: 'Your question could not be sent. Please try again.',
        cloudReadError: 'The shared queue could not be loaded. Please reload the page.',
        cloudVoteError: 'Your vote could not be saved. Please try again.'
       },
      community: { title: 'What the community says', sub: 'Real people reading unreal things.' },
      pricing: {
       title: 'Support the lab, request your own chaos',
       sub: 'Reading stays free forever. Support with $99 MXN and we research and publish your “what if…?” with your name in the credits.'
       },
      faq: { title: 'Frequently asked questions', sub: 'The serious doubts about a not-so-serious project.' },
      cta: {
        badge: 'Weekly newsletter',
        title: 'Get one ridiculous question every week',
        sub: 'One thought experiment, zero spam, and the kind of content that makes someone reply: “why am I reading this at this hour?”',
        btn: 'I want chaos',
        btnDone: '✓ Inside the chaos',
        fine: 'I promise never to send boring content. If that ever happens, you can blame the multiverse.',
        placeholder: 'you@email.com',
        statusOk: 'You’re on the list. The multiverse writes to you on Fridays.',
        statusDup: 'That email is already registered: you’ve been inside the chaos for a while. ✓',
        statusInvalid: 'Enter a valid email to receive the chaos.'
      },
      footer: {
       privacy: 'Privacy', cookies: 'Cookies', terms: 'Terms', contact: 'Contact',
       tagline: 'Where curiosity has no limits.',
       rights: '© {y} DeCuriosos. All multiverses reserved.',
       thanks: 'Thanks',
       datos: 'Curious data',
       made: 'Made with curiosity, caffeine and dangerous questions.'
      },
      reader: {
        share: 'Share',
        random: '🎲 Another at random',
        back: 'Back to the front page',
        related: 'Keep exploring the chaos'
      },
      support: {
  credit: 'This article was requested by {name}. Thanks for funding the chaos.',
  creditA11y: 'Article requested by a patron',
  cta: '🧪 Request an article — $99 MXN',
  ctaSecondary: '☕ Buy a coffee, no request',
  footnote: 'Your name on the article and the',
  footnoteLink: 'wall',
  priceNote: 'one-time · Ko-fi',
  stepsTitle: 'How it works',
  rulesTitle: 'Lab rules'
},
thanks: {
  metaTitle: 'Wall of thanks — DeCuriosos',
  metaDesc: 'The people who funded the chaos: every requested article carries their name in the credits.',
  badge: 'Patrons of chaos',
  title: 'Wall of thanks',
  sub: 'Every name on this wall funded a thought experiment. If yours isn’t here yet, you know where the button lives.',
  empty: 'No patrons on the wall yet. The first name here gets eternal glory (and an article with their signature).',
  credit: 'Requested by',
  back: '← Back to the front page'
},
      post: {
        toc: 'In this experiment',
        prev: 'Previous',
        next: 'Next',
        all: 'See all articles'
      },
      archive: {
        metaTitle: 'More articles — DeCuriosos',
        metaDesc: 'Archive of absurd thought experiments: every lab episode that doesn’t fit on the front page.',
        badge: 'Lab archive',
        title: 'More articles to ruin your afternoon',
        sub: 'Every episode that doesn’t fit on the front page. Filter, search and open the one that steals your productivity.',
        back: '← Back to the front page',
        navArchive: 'Archive',
        moreCta: 'See more articles',
        moreHint: '{n} more episodes waiting in the archive'
      },
   mascot: {
     hero: 'Come in! Today we break physics.',
     night: 'I also read at 2 a.m.…',
     buzon: 'Write your question, I’ll keep it safe.',
     cta: 'One per week, I promise!',
     artHero: 'Shh… reading time.',
     artToc: 'The chaos map, this way.',
     artRelated: 'More chaos over there.',
     archive: 'I’m the archivist: search without fear.'
    },
      legal: {
badge: 'Legal',
updated: 'Last updated: {d}',
writeBtn: '✉️ Write to the lab',
consentTitle: '🍪 Cookies for controlled chaos',
consentText: 'We use our own storage for language, votes and preferences. With your permission we add Google Analytics (measurement) and Google AdSense (ads); Supabase stores the community mailbox queue for review and publication.',
accept: 'Accept all',
reject: 'Essential only',
manage: 'Cookie preferences',
policy: 'Cookie policy',
consentSaved: 'Preferences saved. The multiverse respects your choice.'
},
    pwa: {
      install: 'Install app',
      installed: '🎉 App installed. See you on your home screen.',
      already: 'You are already using the installed app.',
      helpTitle: 'Install DeCuriosos',
      helpIos1: 'Tap the Share button in Safari.',
      helpIos2: 'Choose "Add to Home Screen".',
      helpIos3: 'Confirm with Add.',
      helpOther1: 'Open the browser menu (⋮ or ⋯).',
      helpOther2: 'Choose "Install app" or "Add to Home Screen".',
      helpOther3: 'Confirm the installation.',
      helpNote: 'The app opens without browser bars and works even offline.'
    },
toasts: {
copied: 'Link copied. Let the chaos spread.',
        filtersCleared: 'Filters cleared. The chaos is whole again.',
        questionAdded: '📮 Question launched into the lab. It’s in the queue.',
        questionRemoved: 'Question removed from the lab.',
        undo: 'Undo',
        subscribed: '🎉 Subscription confirmed. First ridiculous question: on its way.',
        already: 'That email is already inside the chaos. ✓',
        langChanged: 'Language switched to English.'
      },
      datos: {
        title: 'Curious facts laboratory',
        sub: 'Things Chispa researched so you don’t have to. All of them sound fake. Some almost are.',
        badge: 'According to Chispa',
        pageSub: 'The complete archive of half-truths, documented with love and zero journalistic rigor.',
        veredicto: 'Verdict',
        seeAll: 'See all curious facts',
        back: '← Back to the front page',
        empty: 'No facts in the lab yet. Chispa is investigating.',
        metaTitle: 'Curious facts laboratory — DeCuriosos',
        hintFront: 'Tap to flip',
        hintBack: 'Tap to flip back',
        prev: 'Previous',
        next: 'Next',
        metaDesc: 'Absurdly documented facts that sound fake but feel true. Courtesy of Chispa and her imaginary research team.'
      },
    },

    content: {
      stats: [
        { id: 'posts', label: 'published scenarios' },
        { id: 'reads', label: 'monthly reads' },
        { id: 'time', label: 'average reading time' },
        { id: 'share', label: 'share it with friends' }
      ],
      painPoints: [
        { id: 'gray', title: 'Gray headlines', text: 'Everything looks written from the same boring template.' },
        { id: 'data', title: 'Data without fun', text: 'The information is fine, but it lacks spark, drama and chaos.' },
        { id: 'curiosity', title: 'Curiosity without reward', text: 'You have incredible questions and the internet only answers with lukewarm takes.' }
      ],
      nightItems: [
        { id: 'n1', text: '“What if dinosaurs had Wi-Fi?”' },
        { id: 'n2', text: '“What if my cat could vote?”' },
        { id: 'n3', text: '“What if the Moon were a disco ball?”' }
      ],
      benefits: [
        { id: 'premise', title: 'Impossible premise', text: 'We start from a question nobody asked in a serious meeting, but everyone asked silently.' },
        { id: 'cinema', title: 'Cinematic storytelling', text: 'No dry answers: this reads like a movie with a dubious budget and a glorious ending.' },
        { id: 'science', title: 'Science in disguise', text: 'Real facts in the service of the absurd. You learn without noticing.' },
        { id: 'debate', title: 'Instant debate', text: 'Every article is built to be shared, argued about, and to wonderfully ruin any serious conversation.' }
      ],
      steps: [
        { id: 'launch', title: 'Launch the question', text: 'Write the most ridiculous doubt you can think of in the mailbox below. Yes, the one that actually works.' },
        { id: 'break', title: 'The lab breaks it', text: 'We cross logic, history, science and soap-opera drama until the answer becomes epic.' },
        { id: 'share', title: 'Share the verdict', text: 'You send it to your group, someone replies “this makes no sense”, and then it worked.' }
      ],
      testimonials: {
        title: 'The community asks, the lab answers',
        sub: 'Real questions we have already approved and the live numbers of the chaos. Yours could be next.'
      },
      support: {
  title: 'Your question, published with your signature',
  text: 'For $99 MXN we research, write and publish your “what if…?” in the lab’s absurd-documented style. Your name appears on the article and on the wall of thanks.',
  steps: [
    { id: 'pay', title: 'Support and write your question', text: 'Open Ko-fi, make your $99 MXN support and write your “what if…?” in the message field.' },
    { id: 'review', title: 'We review within 48 h', text: 'If it fits the lab, we confirm by email. If it doesn’t, you get a 100% refund.' },
    { id: 'publish', title: 'We publish with your name', text: 'In 2–4 weeks the article is live with the credit: “requested by you”.' }
  ],
  rules: [
    'We don’t accept: partisan politics, adult content, defamation, or medical/legal advice.',
    'If your request doesn’t fit, we refund 100% with no awkward questions.',
    'Style, verdict and final content decisions belong to the lab; the topic is yours.'
  ]
},
      faq: [
        { id: 'science', q: 'Is this real science?', a: 'Not exactly. We use logic, data and real context as ingredients, but the main goal is to laugh, imagine and share.' },
        { id: 'propose', q: 'Can I propose a question?', a: 'Yes: the Chaos mailbox is open. Write your “what if…?” and it will be sent to the lab for review. If approved, it will appear in the public queue.' },
        { id: 'funding', q: 'How is the project funded?', a: 'With Google AdSense and optional support via Ko-fi: for $99 MXN you can request an article with your name in the credits. The priority is that the experience never becomes invasive or ruins the reading.' },
        { id: 'cadence', q: 'How often do you publish?', a: 'The healthy goal is at least one scenario per week. More chaos might be better, but we also need to sleep.' },
        { id: 'share', q: 'Can I share the articles?', a: 'Please do. Every article has a share button with a direct link. The only rule: if you win an absurd argument, mention the source.' }
         ],
   legal: {
     updated: '2026-12-05',
     email: 'hola@decuriosos.com',
     pages: {
       privacidad: {
         title: 'Privacy policy',
         desc: 'What data the lab processes, who it shares it with and how to exercise your rights.',
         blocks: [
           { h: 'Controller', p: ['DeCuriosos ("the lab") is an independent editorial project. For any personal-data matter use the email published on the Contact page; we reply within 30 days.'] },
           { h: 'Data we process', ul: ['Minimal technical data Google Analytics and Google AdSense process with your consent: cookie identifiers, pages viewed and approximate country.', 'What you write in the Chaos mailbox is sent to our database (Supabase) for review and possible publication in the community queue; language, consent, your vote markers, your anonymous vote identifier and the submission-limit control stay on your device.'] },
           { h: 'Purposes and legal basis', ul: ['Audience measurement and content improvement: your consent (Analytics).', 'Advertising that funds the lab: your consent (AdSense).', 'Lab features (queue, votes, language, subscription): performance of the usage relationship or consent as applicable.', 'We never sell your data nor profile what you write in the mailbox.'] },
           { h: 'Third parties: Google and Supabase', p: ['Google Ireland Ltd. (Analytics and AdSense) and Supabase Inc. (database and auth) act as processors. Google may transfer data outside the EEA under standard contractual clauses; Supabase will host in the region we configure (EU by default). Their policies detail cookies and transfers.'] },
           { h: 'Retention', p: ['Measurement and ad cookies last as stated in the Cookie policy. Mailbox questions are kept in Supabase while the project exists or until you request deletion; language, consent and your vote markers remain on your device until you delete them.'] },
           { h: 'Your rights', p: ['You may access, rectify, erase, object, restrict and port your data, and withdraw consent anytime via "Cookie preferences" or by writing to us. In the UK/EU you may complain to your supervisory authority; in California, exercise CCPA/CPRA rights without discrimination.'] },
           { h: 'Minors', p: ['The lab does not target children under 13 nor knowingly collect their data. If we detect a minor’s submission or account, we delete it.'] },
           { h: 'Changes', p: ['We will update this policy when services change (for example when enabling Supabase or AdSense). The version date appears above; material changes will be announced on the front page.'] }
         ]
       },
       cookies: {
         title: 'Cookie policy',
         desc: 'Which cookies and storage the lab uses, what for and how to control them.',
         blocks: [
           { h: 'What we use and why', p: ['We use our own local storage so the lab works (language, votes, mailbox submission limits, preferences and consent) and, only with your permission, third-party cookies from Google Analytics (measurement) and Google AdSense (ads). Supabase uses technical session cookies for the community mailbox queue and admin access.'] },
           { h: 'Inventory', table: { head: ['Name', 'Provider', 'Purpose', 'Duration'], rows: [
             ['qps_lang, qps_votes, qps_emails, qps_consent, qps_voter_id, qps_questions_submitted_at','DeCuriosos (localStorage)','Preferences, votes, consent, mailbox submission limits and anonymous vote identifier','Until you delete them'],
             ['qps_questions','DeCuriosos (localStorage)','Local mailbox queue only if Supabase is disabled or unavailable','Until you delete them'],
             ['_ga, _ga_<ID>', 'Google Analytics', 'Distinguish visitors and measure audience', '2 years'],
             ['__gads, __gpi, __eoi', 'Google AdSense', 'Ad frequency, measurement and anti-fraud', '13 / 13 / 6 months'],
             ['IDE, DSID, test_cookie', 'Google (DoubleClick)', 'Personalised ads and cookie check', '13 months / session / session'],
             ['sb-<ref>-auth-token', 'Supabase', 'Technical session for the community mailbox (queue)', 'Session / 1 week']
           ] } },
           { h: 'Managing consent', p: ['On first visit you see the banner: "Accept all" enables measurement and ads; "Essential only" keeps the lab working without them. Change it anytime from "Cookie preferences" in the footer; the change applies instantly and is stored in qps_consent.'] },
           { h: 'How to disable further', ul: ['From your browser: block or delete cookies and site data (Chrome, Safari, Firefox, Edge).', 'Google personalised ads: adssettings.google.com.', 'Google Analytics measurement: tools.google.com/dlpage/gaoptout.', 'Without essential cookies, the mailbox and language cannot be remembered between visits.'] },
           { h: 'More information', p: ['For data, rights and transfer details see the Privacy policy and the Contact page.'] }
         ]
       },
       terminos: {
         title: 'Terms and conditions',
         desc: 'The lab’s rules of use: what you may do, what you may not and who owns what.',
         blocks: [
           { h: 'Purpose', p: ['These terms govern the use of DeCuriosos, an editorial lab of humorous thought experiments. By browsing you accept these terms and the Privacy policy.'] },
           { h: 'Permitted use', ul: ['Read, share and cite articles mentioning the source and linking to the original.', 'Propose questions in the mailbox and vote on others’, respectfully and without spam.', 'Do not use the site for unlawful activity, mass scraping, impersonation or infrastructure harm.'] },
           { h: 'Intellectual property', p: ['Texts, the mascot Chispa and the design are the lab’s work, except third-party resources under their licences. You may share short excerpts with attribution; full or commercial reproduction requires written permission.'] },
           { h: 'Editorial content', p: ['Articles are entertainment with a real basis: they are not scientific, legal, medical or financial advice. "Verdicts" are documented humour, not recommendations.'] },
           { h: 'Links and third parties', p: ['We link to Google and Supabase services and social networks; we do not control their content or policies. Advertising is labelled as such and governed by your cookie consent.'] },
           { h: 'Liability', p: ['The site is provided "as is": we do not guarantee continuous availability or absence of errors. To the extent the law allows, we are not liable for indirect damages from use or inability to use.'] },
           { h: 'Governing law', p: ['These terms are governed by the laws of the United Mexican States; for users in the EU or California, mandatory data-protection and consumer rules of their jurisdiction also apply. Any dispute will first be attempted to resolve by direct contact.'] }
         ]
       },
       contacto: {
         title: 'Contact',
         desc: 'The official channel for questions, press, corrections and data rights.',
         blocks: [
           { h: 'Write to us', p: ['For questions, press, corrections, data rights or collaborations use the email in the button below. There is no backend form yet: direct email is the official channel.'] },
           { h: 'What to include', ul: ['A clear subject: "Personal data", "Correction", "Press" or "Collaboration".', 'If exercising rights: the specific data and what you want done (access, rectification, erasure…).', 'If reporting a bug: the article or section and what you saw.'] },
           { h: 'Timeframes', p: ['We reply within 30 calendar days; data rights are handled within the applicable legal deadline (1 month in the EU, 45 days in California).'] },
           { h: 'Privacy of your message', p: ['Your email if you subscribe to the newsletter is stored on your device and in our database (Supabase) as the lab mailing list.'] }
         ]
       }
     }
   }
   },
 articles: {
      'era-medieval-con-tu-telefono': {
        title: 'What if you landed in the medieval era with only your phone?',
        excerpt: 'Limited battery, zero signal, and a crowd convinced your flashlight is a miracle.',
        hook: 'Short answer: you’d be the most wanted wizard and the worst influencer in history.',
        tags: ['History', 'Technology', 'Survival'],
        body:
          '<p>You appear in the year 1247 wearing whatever you had on, phone at 68%. No charger, no signal, nobody who understands what a “brightness setting” is. Welcome to the Middle Ages: the only place where your most valuable device is officially a suspicious object.</p>' +
          '<h2>Minute 0: the social blackout</h2>' +
          '<p>Your first instinct will be to look for Wi-Fi. Your second, to record a story. Both fail with a silent violence no mindfulness app can match. No notifications, no maps, no way to know whether “the town square” has reviews, you discover something terrifying: <strong>medieval boredom is an extreme sport</strong>.</p>' +
          '<h2>The battery: your countdown</h2>' +
          '<p>A modern phone lasts about 24–48 hours with moderate use. In survival mode (flashlight off, screen at minimum, zero temptation to check the gallery) you could stretch it to three days. Three days of magic. After that, a very expensive glass brick nobody knows the use of, except perhaps as a luxury mirror.</p>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>In the 13th century, most people had never seen an object that emitted its own light without fire. A lit screen wasn’t technology: it was theology.</p></div>' +
          '<h2>Flashlight mode: accidentally a god</h2>' +
          '<p>You turn on the flashlight to find the bathroom and three peasants drop to their knees. Congratulations: you just founded a religion by accident. The problem is that new religions need constant miracles, and your miracle has 68% battery that drops every time someone asks for “the little light again”.</p>' +
          '<ul><li>Day 1: you are a benevolent wizard.</li><li>Day 2: you are a wizard with a full schedule.</li><li>Day 3: you are a fraud with a dead rectangle.</li></ul>' +
          '<h2>The verdict</h2>' +
          '<p>You’d survive, but not as an influencer: as a brief legend. Your phone would be remembered for generations as “the mirror that trapped the sun”, and you as the person who knew very strange things about hygiene and germs. In 1247, that’s already a superpower.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>You’d be the most wanted wizard in the kingdom and the worst influencer in history: 72 hours of content, zero engagement, series finale cancelled by the Inquisition.</p></div>'
      },

      'gatos-pudieran-votar': {
        title: 'What if cats could vote?',
        excerpt: 'Campaigns based on naps, taxes payable in tuna, and zero respect for debate.',
        hook: '600 million voters who sleep 16 hours a day and ignore you as a sport.',
        tags: ['Animals', 'Society', 'Feline democracy'],
        body:
          '<p>There are about 600 million domestic cats in the world. If they all voted, no human would ever win an election again without first negotiating with a being that sleeps 16 hours a day and ignores you as a sport.</p>' +
          '<h2>Feline democracy</h2>' +
          '<p>Cats wouldn’t vote by ideology: they’d vote by <strong>blanket temperature and tuna quality</strong>. Human parties would have to rewrite their entire platforms. “Progressive taxes” would become “taxes payable in wet-food pouches”. Political rhetoric would finally reach its ultimate form: promising cardboard boxes for everyone.</p>' +
          '<h2>Campaigns: naps and tuna</h2>' +
          '<p>Rallies would change forever. No 40-minute speeches: cats demand events of at most 4 minutes, followed by a mandatory collective nap. Electoral debates would consist of two candidates staring at each other until one blinks. Honestly, an improvement.</p>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>Cats domesticated their relationship with us in their favor: they live for free, eat for free, and make us believe the idea was ours. A perfect political campaign has been running for millennia.</p></div>' +
          '<h2>The abstention problem</h2>' +
          '<p>Feline voter turnout would be 12%: the rest would be asleep, on top of the newspaper with the results, or would have decided that the ballot box is a box and therefore their property. The voter registry would be a glorious administrative chaos: “voter’s name?” — “Mishi. No, the other Mishi.”</p>' +
          '<h2>The verdict</h2>' +
          '<p>Politics would be more honest, because a cat can’t pretend to care about you. And calmer: any government crisis would be solved by putting a sunbeam on the floor and waiting for the cabinet to sit on it.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>The party promising sunny windows and banning vacuum cleaners would win. Humanity would lose every election, but for the first time would understand exactly why.</p></div>'
      },

      'luna-bola-de-espejos': {
        title: 'What if the Moon were a disco ball?',
        excerpt: 'Bright nights, dramatic tides, and all of humanity in disco mode.',
        hook: '3,474 km of diameter of pure reflective partying. Astronomy enters panic mode.',
        tags: ['Space', 'Physics', 'Cosmic party'],
        body:
          '<p>We replace our satellite with a mirror sphere of the same size: 3,474 km of diameter of pure reflective partying. Earth officially enters disco mode and astronomy officially enters panic mode.</p>' +
          '<h2>Goodbye, dark nights</h2>' +
          '<p>A mirror Moon would reflect sunlight specularly: not a soft glow, but <strong>aimed flashes</strong>. Every night, a bright spot would sweep across the Earth’s surface like the spotlight of a cosmic concert. Whole towns would have their “flash hour”, and insomniacs would have a spectacular new excuse.</p>' +
          '<h2>Physics gets intense</h2>' +
          '<p>Mirrors reflect, but they also absorb some energy. Solar radiation pressure would push the sphere differently than it pushes today’s lunar rock: the orbit would need constant fine adjustments, like a DJ correcting the BPM. Tides would still exist (mass rules), but astronomers would have to recalculate everything with the face of someone watching their thesis turn into a disco ball.</p>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>The real Moon reflects only about 12% of the light it receives: it’s darker than asphalt. We’ve spent our whole lives calling it “luminous” out of politeness.</p></div>' +
          '<h2>Astronomy on hard mode</h2>' +
          '<p>Optical telescopes would be useless every time the flash pointed at an observatory. Humanity would have to invent scheduled astronomy: “the universe only allows itself to be observed on Tuesdays from 3 to 4”. Bats, owls and romantic teenagers would file formal complaints.</p>' +
          '<h2>The verdict</h2>' +
          '<p>Yes, it would be beautiful. Yes, it would be an ecological and scientific disaster. But let’s admit it: the first photo of Earth lit by a giant disco ball would break the internet forever, and that’s an achievement no gray rock has ever managed.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>Earth would be the most expensive dance floor in the solar system: free entry, ecological hangover included, and a DJ (the Sun) who never takes requests.</p></div>'
      },

      'playlist-controlara-el-clima': {
        title: 'What if your playlist controlled the weather?',
        excerpt: 'Ballads cause rain, reggaeton triggers heat waves, and shuffle mode is a natural disaster.',
        hook: 'Every play has consequences. Your music taste becomes public policy.',
        tags: ['Music', 'Chaos', 'Meteorology'],
        body:
          '<p>We connect your streaming account to the global weather system. Every play has consequences. Every “skip song” is an atmospheric phenomenon. Your music taste becomes public policy.</p>' +
          '<h2>The weather report sounds weird</h2>' +
          '<p>“Tomorrow sunny with a chance of sad ballads in the afternoon.” Weather presenters would have to learn music theory. Storm alerts would arrive with a preliminary message: <strong>“someone just put on reggaeton at 7 a.m., bundle up”</strong>.</p>' +
          '<h2>Genres and their disasters</h2>' +
          '<ul><li>Ballads: drizzle, institutionalized melancholy.</li><li>Reggaeton: heat waves and 90% humidity.</li><li>Lo-fi for studying: constant fog, national productivity at all-time highs.</li><li>Metal: hail. Nobody knows why. Everyone accepts it.</li><li>Jazz: unpredictable weather that apologizes afterwards.</li></ul>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>Humans already use music to regulate the collective mood: anthems, protest songs, the chorus everyone shouts. Controlling the weather would just be the next logical step of something we already do.</p></div>' +
          '<h2>Shuffle mode: weapon of mass destruction</h2>' +
          '<p>A single user hitting “shuffle” on a 4,000-song playlist would trigger a cold front, three rainbows and a microclimate of confusion in your city. Governments would ban shuffle in public spaces. DJs would be considered emergency personnel.</p>' +
          '<h2>The verdict</h2>' +
          '<p>Humanity would finally develop cultural responsibility: knowing that playing “that song” about your ex can cause floods makes you a more considerate person. Or a meteorological villain. Up to you.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>The weather would be fair for the first time: it would rain exactly on whoever put the sad song on at the party. Pure atmospheric democracy.</p></div>'
      },

      'wifi-en-antiguo-egipto': {
        title: 'What if Wi-Fi existed in Ancient Egypt?',
        excerpt: 'Influencer pharaohs, pyramids with reviews, and hieroglyphs turned into memes.',
        hook: 'The internet 4,500 years early. Human history becomes an infinite feed.',
        tags: ['History', 'Internet', 'Pyramids'],
        body:
          '<p>Year 2500 BC. The pyramids are under construction and someone installs a router in the king’s chamber. Ancient Egypt discovers the internet 4,500 years ahead of schedule, and human history becomes an infinite feed.</p>' +
          '<h2>Influencer pharaohs</h2>' +
          '<p>The pharaoh already believed he was a god; now he’d have metrics to prove it. Followers, likes, organic reach: royal propaganda would reach its definitive form. Throne speeches would be written with the algorithm in mind. <strong>“Today I ordered a monument built. Link in my bio (a stele)”</strong>.</p>' +
          '<h2>Pyramids with reviews</h2>' +
          '<p>“★★★★☆ Impressive, but the queue to get in is eternal and there’s no shade.” Builders would receive real-time feedback, architects would have reputation crises, and the Old Kingdom would invent community management 4,000 years before anyone else.</p>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>Egyptians were already branding masters: repeated names, consistent iconography, messages carved to last millennia. They were basically doing content marketing in stone. Wi-Fi would only have given them speed.</p></div>' +
          '<h2>Hieroglyphs: the first memes</h2>' +
          '<p>A writing system with birds, eyes and seated people is, structurally, a sticker pack. Egyptians would have dominated the meme economy: reusable templates, recognizable formats, instant visual humor. The Eye of Horus would be the most used “careful, watch out” sticker on the Nile.</p>' +
          '<h2>The verdict</h2>' +
          '<p>Egypt would have collapsed anyway, but with better records: every dynastic crisis documented in threads, every drought with its hashtag. And we, today, would have to study “history of the internet” instead of “ancient history”. The syllabus would be identical.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>The pyramids would still stand, but full of one-star reviews written by Middle Kingdom tourists. The mystery would die; the engagement would be eternal.</p></div>'
      },

      'memes-moneda-oficial': {
        title: 'What if memes were official currency?',
        excerpt: 'Inflation would depend on humor, banks would be WhatsApp groups, and savings would be a sticker.',
        hook: 'The world economy becomes honest: everything depends on whether something is funny.',
        tags: ['Internet', 'Economy', 'Laughter'],
        body:
          '<p>The central bank adopts the meme as its unit of account. A well-executed visual joke pays the rent. The world economy becomes, for the first time, honest: everything depends on whether something is funny.</p>' +
          '<h2>The central bank is a WhatsApp group</h2>' +
          '<p>Monetary policy would be decided in a group called “Issuance Committee 🏦😂”. Raising rates would mean pinning a message. Inflation would be measured by counting how many times the same meme gets forwarded until it stops being funny: <strong>we already do that for free, now it would be economic science</strong>.</p>' +
          '<h2>Inflation measured in laughter</h2>' +
          '<p>A fresh meme is worth a lot. A burned-out meme is worth zero. Savers would have to diversify across formats: stickers, gifs, screenshots with text on top. Investment funds would hire “humor analysts” with the same seriousness they now hire risk analysts.</p>' +
          '<div class="fact-box"><p class="label">Uncomfortable fact</p><p>The value of any currency is shared trust: it works because we all believe it works. A meme works exactly the same way. The difference is that a meme warns you when it loses value: it stops being funny.</p></div>' +
          '<h2>Savings: vintage stickers</h2>' +
          '<p>Memes from 2012 would be the gold bars of the new system: old, scarce, with a nostalgic value nobody can counterfeit. Your aunt forwarding Tweety birds would technically be an investor in classic assets. Respect.</p>' +
          '<h2>The verdict</h2>' +
          '<p>The economy would be volatile, absurd and strangely transparent. Nobody would understand the system, same as now, but at least crises would come with a funny image, and that’s already a user-experience improvement.</p>' +
          '<div class="verdict-box"><p class="label">Lab verdict</p><p>We’d be just as poor, but with better content. And for the first time in history, “I have no money” and “I have no ideas” would be exactly the same problem.</p></div>'
      }
    }
  }
};
