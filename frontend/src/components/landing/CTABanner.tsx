import { Link } from 'react-router-dom';

export default function CTABanner() {
  return (
    <section className="bg-surface">
      <div className="mx-auto max-w-[720px] px-5 py-20 text-center md:px-8 wide:py-[104px]">
        <h2 className="mb-[18px] font-serif text-h2-sm font-medium text-ink wide:text-h2-serif">
          Ready to never miss a call again?
        </h2>
        <p className="mb-[34px] text-[15.5px] text-ink2 wide:text-[17px]">
          Hear it answer a live call before you pay anything.
        </p>
        <Link
          to="/signup"
          className="rx-press grad-primary inline-flex min-h-[56px] items-center rounded-button px-[34px] text-[16px] font-semibold text-white shadow-cta hover:opacity-90"
        >
          Get started
        </Link>
        <p className="mt-5 text-[12.5px] text-ink3">
          Live in 20 minutes · Cancel anytime · No setup fees
        </p>
      </div>
    </section>
  );
}
