import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

import { api, jsonBody, errorMessage } from "../lib/api";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import TextPlugin from "gsap/TextPlugin";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

gsap.registerPlugin(TextPlugin, ScrambleTextPlugin);

interface ContactUsPayload {
  name: string;
  phone: string;
  email: string;
  title: string;
  brief: string;
}

const ContactForm = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactUsPayload>({
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      title: "",
      brief: "",
    },
  });

  const onSubmit = async (data: ContactUsPayload) => {
    const payload: ContactUsPayload = {
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email.trim(),
      title: data.title.trim(),
      brief: data.brief.trim(),
    };

    try {
      await api<unknown>("/general/contact-us", jsonBody(payload));

      toast.success("Your message has been sent successfully!");
      reset();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const inputStyles = `
    w-full
    bg-transparent
    border-0 border-b border-white/40
    rounded-none
    px-4 py-4
    text-xs font-mono text-white
    placeholder:text-white/90
    placeholder:uppercase
    placeholder:tracking-wide
    outline-none
    focus:border-white
    transition-colors duration-300
  `;

  const errorStyles = "mt-2 text-xs text-red-400";

  const textRef = useRef<HTMLSpanElement>(null);

  const handleMouseEnter = () => {
    if (!textRef.current) return;
    gsap.to(textRef.current, {
      duration: 1,
      scrambleText: {
        text: "SUBMIT",
        chars: "#*!@#$%^&*()_+-=[]{}|;:',.<>/?`~",
        speed: 0.5,
      },
      overwrite: true,
    });
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="w-full bg-transparent text-white"
    >
      <div className="grid grid-cols-1 gap-x-8 gap-y-7 md:grid-cols-2">
        {/* NAME */}
        <div>
          <label htmlFor="contact-name" className="sr-only">
            Name
          </label>

          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            placeholder="NAME"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputStyles}
            {...register("name", {
              required: "Name is required",
              validate: (value) =>
                value.trim().length > 0 || "Name is required",
              minLength: {
                value: 2,
                message: "Name must be at least 2 characters",
              },
            })}
          />

          {errors.name && (
            <p id="name-error" role="alert" className={errorStyles}>
              {errors.name.message}
            </p>
          )}
        </div>

        {/* EMAIL */}
        <div>
          <label htmlFor="contact-email" className="sr-only">
            Email
          </label>

          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="EMAIL"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputStyles}
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Please enter a valid email address",
              },
            })}
          />

          {errors.email && (
            <p id="email-error" role="alert" className={errorStyles}>
              {errors.email.message}
            </p>
          )}
        </div>

        {/* PHONE */}
        <div>
          <label htmlFor="contact-phone" className="sr-only">
            Phone
          </label>

          <input
            id="contact-phone"
            type="tel"
            autoComplete="tel"
            placeholder="PHONE"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            className={inputStyles}
            {...register("phone", {
              required: "Phone number is required",
              pattern: {
                value: /^(?:0[789][01]\d{8}|\+234[789][01]\d{8})$/,
                message: "Enter a valid Nigerian phone number",
              },
            })}
          />

          {errors.phone && (
            <p id="phone-error" role="alert" className={errorStyles}>
              {errors.phone.message}
            </p>
          )}
        </div>

        {/* TITLE */}
        <div>
          <label htmlFor="contact-title" className="sr-only">
            What's this about?
          </label>

          <input
            id="contact-title"
            type="text"
            placeholder="WHAT'S THIS ABOUT"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={inputStyles}
            {...register("title", {
              required: "Please provide a subject",
              validate: (value) =>
                value.trim().length > 0 || "Subject is required",
            })}
          />

          {errors.title && (
            <p id="title-error" role="alert" className={errorStyles}>
              {errors.title.message}
            </p>
          )}
        </div>

        {/* BRIEF */}
        <div className="md:col-span-2">
          <label htmlFor="contact-brief" className="sr-only">
            Your brief
          </label>

          <textarea
            id="contact-brief"
            placeholder="YOUR BRIEF"
            rows={3}
            aria-invalid={!!errors.brief}
            aria-describedby={errors.brief ? "brief-error" : undefined}
            className={`
              ${inputStyles}
              min-h-[110px]
              resize-none
              leading-relaxed
            `}
            {...register("brief", {
              required: "Please tell us a little about your enquiry",
              validate: (value) =>
                value.trim().length > 0 || "Your brief is required",
            })}
          />

          {errors.brief && (
            <p id="brief-error" role="alert" className={errorStyles}>
              {errors.brief.message}
            </p>
          )}
        </div>
      </div>

      {/* SUBMIT */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="
          mt-10
          inline-flex min-h-[42px] min-w-[122px]
          items-center justify-center gap-5
          bg-white px-5 py-3
          text-xs font-mono uppercase text-black
          transition-colors duration-300
          hover:bg-primary
          hover:text-white
          disabled:cursor-not-allowed
          disabled:opacity-50
          group
        "
        onMouseEnter={handleMouseEnter}
      >
        <span ref={textRef}>{isSubmitting ? "SENDING..." : "SUBMIT"}</span>
        <ArrowUpRight />
      </button>
    </form>
  );
};

export default ContactForm;
