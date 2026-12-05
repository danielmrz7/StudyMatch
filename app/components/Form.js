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

export default function Form({ children, ...props }) {
  return (
    <form {...props}>
      <FormStatus />
      {children}
    </form>
  );
}
