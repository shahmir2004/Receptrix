import { Link } from 'react-router-dom';

export default function CTABanner() {
  return (
    <section className="bg-surface">
      <div className="mx-auto max-w-[720px] px-5 py-20 text-center md:px-8 wide:py-[104px]">
        <h2 className="mb-[18px] font-serif text-h2-sm font-medium text-ink wide:text-h2-serif">
          Ready to never miss a patient call again?
        </h2>
        <p className="mb-[34px] text-[15.5px] text-ink2 wide:text-[17px]">
          Start your 3-day free trial — no card required.
        </p>
        <Link
          to="/signup"
          className="inline-block rounded-[13px] bg-primary-strong px-[34px] py-4 text-[16px] font-semibold text-white shadow-cta hover:opacity-90"
        >
          Get started free
        </Link>
        <p className="mt-5 text-[12.5px] text-ink3">
          3-day free trial · Cancel anytime · No setup fees
        </p>
      </div>
    </section>
  );
}
