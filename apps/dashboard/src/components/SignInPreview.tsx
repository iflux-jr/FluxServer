export function SignInPreview() {
  return (
    <section
      className="mx-auto w-full max-w-[390px]"
      aria-labelledby="sign-in-title"
    >
      <p className="font-mono text-xs tracking-[0.1em] text-muted uppercase">
        Control Center
      </p>
      <h1 id="sign-in-title" className="sign-in-title mt-3">
        Sign in to FluxOS
      </h1>

      <p
        className="mt-7 flex min-h-11 items-center gap-2.5 rounded-lg bg-surface px-3.5 py-3 text-[13px] leading-5 text-muted"
        id="sign-in-availability"
      >
        <span className="info-symbol" aria-hidden="true" />
        <span className="text-balance">
          Sign-in is unavailable in this development build.
        </span>
      </p>

      <form
        aria-labelledby="sign-in-title"
        aria-describedby="sign-in-availability"
        autoComplete="off"
        className="mt-[22px] grid gap-[22px] text-sm"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-2">
          <label htmlFor="preview-username">Username</label>
          <input
            className="preview-input"
            id="preview-username"
            placeholder="Enter username"
            type="text"
            disabled
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor="preview-password">Password</label>
          <input
            className="preview-input"
            id="preview-password"
            placeholder="Enter password"
            type="password"
            disabled
          />
        </div>
        <button
          className="preview-submit mt-1 rounded-lg border border-line font-bold"
          type="submit"
          disabled
        >
          Sign in
        </button>
      </form>
    </section>
  );
}
