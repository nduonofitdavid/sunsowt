import BlurCircle from "./blurcircle.component";
import ContactForm from "./contactform.component";
import ContactUsSocials from "./contactussocials.component";

const ContactUsForm = () => {
  return (
    <div className="bg-black z-60">
      <BlurCircle className="right-0" />
      <div className="flex flex-col sm:landscape:flex-row sm:landscape:pl-3 md:flex-row items-center justify-center xl:gap-20">
        <ContactForm />
        <ContactUsSocials />
      </div>
    </div>
  );
};

export default ContactUsForm;
