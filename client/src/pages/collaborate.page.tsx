import CollaborateIntro from "../components/collaborateintro.component";
import AudienceStatsCarousel from "../components/collaboratestatsslider.component";
import PartnershipTiers from "../components/partnershiptier.component";
import PartnerWithUs from "../components/partnerwithus.component";

const Collaborate = () => {
    return <div className="bg-dark-gray">
        <CollaborateIntro/>
        <AudienceStatsCarousel />
        <PartnershipTiers />
        <PartnerWithUs question="Ready to get in the room?" btnMessage="START A CONVERSATION" path="/contact-us" />
    </div>
}

export default Collaborate;