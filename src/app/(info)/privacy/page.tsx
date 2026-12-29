import type { Metadata } from "next";
import { InfoLink, InfoList, InfoPage, InfoSection, InfoTerm } from "../infoPage";

export const metadata: Metadata = { title: "Privacy Policy" };

/** Describes what the platform really does: review it whenever the stored data or its use changes. */
export default function PrivacyPage() {
    return (
        <InfoPage
            title="Privacy Policy"
            intro="What FBI stores about you, what it is used for and who can see it."
            lastUpdated="2026-12-29"
        >
            <InfoSection id="what-we-store" title="What we store">
                <InfoList>
                    <li><InfoTerm>Account:</InfoTerm> your username, your email address and your password, stored only as a hash.</li>
                    <li><InfoTerm>Profile, if you fill it in:</InfoTerm> your full name, bio and avatar.</li>
                    <li><InfoTerm>Activity:</InfoTerm> your test attempts, answers, scores, leaderboard positions and badges.</li>
                    <li><InfoTerm>Content:</InfoTerm> the custom tests you create and the reports you send.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="how-we-use-it" title="How we use it">
                <InfoList>
                    <li>To let you log in, take tests and see your results.</li>
                    <li>To calculate leaderboards and badges.</li>
                    <li>To send you emails about your account, such as verification and password recovery.</li>
                    <li>To review reports and keep the platform safe. For example, your IP address is used to limit repeated requests.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="who-can-see-it" title="Who can see it">
                <InfoList>
                    <li>
                        <InfoTerm>Everyone:</InfoTerm> your username, your leaderboard positions and scores, the custom
                        tests you publish and, on your public profile, your avatar, bio and visible badges.
                    </li>
                    <li><InfoTerm>Only you and the administrators:</InfoTerm> your email address and full name, unless you choose to show them.</li>
                    <li>Other students never see your answers or your test history.</li>
                    <li>The author of a test is never told who reported it.</li>
                </InfoList>
            </InfoSection>

            <InfoSection id="cookies" title="Cookies">
                <p>
                    FBI uses one cookie to keep you logged in. It contains your login details, so log out when you
                    use a shared computer. There are no advertising or analytics cookies.
                </p>
            </InfoSection>

            <InfoSection id="retention" title="Deleting your data">
                <p>You can correct your profile and delete your account yourself. When you delete it:</p>
                <InfoList>
                    <li>Your email address, password, full name, bio, avatar, badges and notifications are erased.</li>
                    <li>Your past results stay in the leaderboards as &quot;Deleted user&quot;.</li>
                    <li>Your custom tests are deleted. Those with attempts or reports are kept as private tests, without your name.</li>
                </InfoList>
                <p>Accounts whose email address is not verified are deleted after 7 days.</p>
            </InfoSection>

            <InfoSection id="questions" title="Questions">
                <p>
                    If you have a question about your data, use <InfoLink href="/report-a-problem">Report a Problem</InfoLink>.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
