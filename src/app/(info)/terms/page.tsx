import type { Metadata } from "next";
import { InfoLink, InfoList, InfoPage, InfoSection } from "../infoPage";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
    return (
        <InfoPage
            title="Terms of Use"
            intro="The rules for using FBI. You accept them when you create an account."
            lastUpdated="2026-12-29"
        >
            <InfoSection id="service" title="The service">
                <p>
                    FBI is a study platform aimed mainly at students of the University of Lleida. Its tests are
                    study material: scores, positions and badges have no academic value and do not replace the
                    assessment of any subject.
                </p>
            </InfoSection>

            <InfoSection id="account" title="Your account">
                <InfoList>
                    <li>Register with an email address of your own and verify it before logging in.</li>
                    <li>Keep your password secret and do not share your account.</li>
                    <li>You can stop using FBI and delete your account whenever you want.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="content" title="Content you create">
                <InfoList>
                    <li>You are responsible for the custom tests you write.</li>
                    <li>Only publish content that you have the right to share.</li>
                    <li>When you publish a test, other users can see it and take it.</li>
                    <li>Do not publish offensive, discriminatory or illegal content, or personal data about other people.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="fair-play" title="Fair play">
                <InfoList>
                    <li>Do not try to alter scores, leaderboards or badges.</li>
                    <li>Do not use several accounts to gain an advantage.</li>
                    <li>Do not overload the platform or try to access other people&apos;s data.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="moderation" title="Moderation">
                <p>
                    Administrators review reports, and can withdraw content or suspend accounts that break these
                    terms. If something is wrong, <InfoLink href="/report-a-problem">report a problem</InfoLink>.
                </p>
            </InfoSection>

            <InfoSection id="your-data" title="Your data">
                <p>
                    The <InfoLink href="/privacy">Privacy Policy</InfoLink> explains what we store about you and why.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
