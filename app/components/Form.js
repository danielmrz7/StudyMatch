"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";

function FormStatus() {
  const { pending } = useFormStatus();

  useEffect(() => {
    document.documentElement.classList.toggle("is-loading", pending);
    return () => {
      document.documentElement.classList.remove("is-loading");
    };
  }, [pending]);

  return null;
}

export default function Form({ children, confirmMessage, ...props }) {
  function handleSubmit(e) {
    const message = e.currentTarget.getAttribute("data-confirm");
    if (message && !window.confirm(message)) {
      e.preventDefault();
    }
  }

  return (
    <form {...props} data-confirm={confirmMessage} onSubmit={handleSubmit}>
      <FormStatus />
      {children}
    </form>
  );
}
