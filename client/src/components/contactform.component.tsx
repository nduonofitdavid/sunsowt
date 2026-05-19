"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type EnquiryType = "event / ticket" | "partnership" | "press" | "other";

interface ContactFormData {
  name: string;
  email: string;
  message: string;
  enquiryType: EnquiryType;
}

const ENQUIRY_OPTIONS: EnquiryType[] = [
  "event / ticket",
  "partnership",
  "press",
  "other",
];

const ContactForm = () => {
  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: "",
    message: "",
    enquiryType: "event / ticket",
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load cached form data on mount
  useEffect(() => {
    const cachedData = localStorage.getItem("contact-form");
    if (cachedData) {
      try {
        const parsedData: ContactFormData = JSON.parse(cachedData);
        setFormData(parsedData);
      } catch {
        console.error("Failed to parse cached form data");
      }
    }
  }, []);

  // Cache form data whenever it changes
  useEffect(() => {
    localStorage.setItem("contact-form", JSON.stringify(formData));
  }, [formData]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEnquiryTypeChange = (enquiry: EnquiryType) => {
    setFormData((prev) => ({
      ...prev,
      enquiryType: enquiry,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      alert("Please fill in all fields");
      return;
    }

    setIsLoading(true);

    // Simulate API call
    setTimeout(() => {
      setIsSubmitted(true);
      localStorage.removeItem("contact-form");
      setFormData({
        name: "",
        email: "",
        message: "",
        enquiryType: "event / ticket",
      });
      setIsLoading(false);

      // Reset success message after 3 seconds
      setTimeout(() => setIsSubmitted(false), 3000);
    }, 1000);
  };

  return (
    <div className="relative z-60 p-7 w-[360px] min-xs:w-[400px] md:w-[490px] lg:w-[500px] xl:w-[600px] text-white p-4 md:p-8 space-grotesk">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-2xl mx-auto"
      >
        {/* Header */}
        <div className="mb-8 md:mb-12">
          <h1 className="text-xl lg:text-3xl font-bold text-white mb-8">
            I am reaching out about
          </h1>

          {/* Enquiry Type Buttons */}
          <div className="w-[250px]">
            <div className="grid grid-cols-2 gap-4">
              {ENQUIRY_OPTIONS.map((option) => (
                <motion.button
                  key={option}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleEnquiryTypeChange(option)}
                  className={`py-2 w-[120px] font-medium text-sm transition-colors space-grotesk ${
                    formData.enquiryType === option
                      ? "bg-primary text-white"
                      : "bg-transparent text-white border border-gray-text hover:border-primary hover:text-primary"
                  }`}
                >
                  {option}
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        {/* Form */}
        <motion.form
          onSubmit={handleSubmit}
          className="border border-gray-text rounded-lg p-6 md:p-8 bg-dark-gray"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {/* Name Field */}
          <div className="mb-6">
            <label
              htmlFor="name"
              className="block text-sm md:text-base text-white space-grotesk-bold mb-2"
            >
              name
            </label>
            <input
              id="name"
              type="text"
              name="name"
              placeholder="enter your name..."
              value={formData.name}
              onChange={handleInputChange}
              className="w-[70%] px-4 py-3 bg-white text-black placeholder:text-sm placeholder-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
              required
            />
          </div>

          {/* Email Field */}
          <div className="mb-6">
            <label
              htmlFor="email"
              className="block text-sm md:text-base space-grotesk-bold text-white mb-2"
            >
              email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="example@gmail.com"
              value={formData.email}
              onChange={handleInputChange}
              className="w-[70%] px-4 py-3 bg-white text-black placeholder:text-sm placeholder-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
              required
            />
          </div>

          {/* Message Field */}
          <div className="mb-8">
            <label
              htmlFor="message"
              className="block text-sm md:text-base space-grotesk-bold text-white mb-2"
            >
              message
            </label>
            <textarea
              id="message"
              name="message"
              placeholder="Tell us what you need..."
              value={formData.message}
              onChange={handleInputChange}
              rows={6}
              className="w-[75%] px-4 py-3 bg-white text-black placeholder:text-sm placeholder-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-primary transition resize-none"
              required
            />
          </div>

          {/* Submit Button */}
          <motion.button
            type="submit"
            disabled={isLoading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full md:w-auto text-sm px-8 py-3 bg-primary hover:bg-deep-primary text-white font-bold rounded transition-colors disabled:bg-primary disabled:cursor-not-allowed"
          >
            {isLoading ? "sending..." : "send message"}
          </motion.button>

          {/* Success Message */}
          {isSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 p-4 bg-green-500 text-white rounded text-center font-medium"
            >
              Message sent successfully!
            </motion.div>
          )}
        </motion.form>
      </motion.div>
    </div>
  );
};

export default ContactForm;
