import Link from 'next/link';

const DISCIPLINES = [
  {
    name: '50 m Prone',
    text: 'Lying down, at 50 metres. Position, trigger control and reading the wind decide every shot.',
  },
  {
    name: '50 m 3-Position',
    text: 'Kneeling, prone and standing in one match. It asks for balance as much as accuracy.',
  },
  {
    name: 'F-Class',
    text: 'Precision target rifle with its own equipment rules, in two classes: Open and Target Rifle.',
  },
];

const STEPS = [
  {
    title: 'Read how it works',
    text: 'Coaching pages for new and improving shooters.',
    href: '/coaching',
    link: 'Go to coaching',
  },
  {
    title: 'Visit a match',
    text: 'See the venue and the programme before you enter.',
    href: '/events',
    link: 'Find a match',
  },
  {
    title: 'Create an account',
    text: 'Enter matches and keep your scores in one place.',
    href: '/register',
    link: 'Create an account',
  },
];

export default function HomeDisciplines() {
  return (
    <section className="bg-satrf-green text-white" aria-labelledby="start-heading">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8 lg:py-24">
        <div>
          <h2 id="start-heading" className="font-heading text-3xl font-bold sm:text-4xl">
            New to target rifle?
          </h2>
          <ol className="mt-8 space-y-8">
            {STEPS.map((step, index) => (
              <li key={step.href} className="flex gap-5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-satrf-gold font-heading font-bold"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-heading text-xl font-bold">{step.title}</h3>
                  <p className="mt-1 text-white/85">{step.text}</p>
                  <Link
                    href={step.href}
                    className="mt-2 inline-block py-1 font-semibold text-[#E9C46F] underline underline-offset-4 hover:text-white"
                  >
                    {step.link}
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="font-heading text-3xl font-bold sm:text-4xl">What we shoot</h2>
          <dl className="mt-8 divide-y divide-white/20 border-y border-white/20">
            {DISCIPLINES.map((discipline) => (
              <div key={discipline.name} className="py-6">
                <dt className="font-heading text-xl font-bold">{discipline.name}</dt>
                <dd className="mt-2 text-white/85">{discipline.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
