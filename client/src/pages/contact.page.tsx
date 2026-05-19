import ContactIntro from "../components/contactintro.component";
import ContactUsForm from "../components/contactusform.component";

const Contact = () => {
  return (
    <div className="bg-dark-gray z-60">
      <ContactIntro />
      <ContactUsForm />
    </div>
  );
};
export default Contact;
