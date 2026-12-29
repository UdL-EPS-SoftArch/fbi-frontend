import type { Metadata } from "next";
import { InfoLink, InfoList, InfoPage, InfoSection, InfoTerm } from "../infoPage";

export const metadata: Metadata = { title: "How It Works" };

export default function HowItWorksPage() {
    return (
        <InfoPage
            title="How It Works"
            intro="FBI helps you prepare your subjects with tests, follow your progress and compete with other students."
        >
            <InfoSection id="getting-started" title="Getting started">
                <p>
                    Anyone can browse the <InfoLink href="/subjects">subjects</InfoLink> and
                    the <InfoLink href="/tests">test catalog</InfoLink>. To take a test, create your own or earn
                    badges you need a free account with a verified email address.
                </p>
            </InfoSection>

            <InfoSection id="tests" title="Official and custom tests">
                <InfoList>
                    <li>
                        <InfoTerm>Official tests</InfoTerm> are prepared and published by the administrators. They are
                        the only ones that count for the leaderboards and badges.
                    </li>
                    <li>
                        <InfoTerm>Custom tests</InfoTerm> are written by students to practise. You can keep yours
                        private or publish them for everyone. They never affect the leaderboards or badges.
                    </li>
                </InfoList>
            </InfoSection>

            <InfoSection id="scoring" title="Scoring">
                <InfoList>
                    <li>Each question has exactly one correct answer and is worth a number of points.</li>
                    <li>A correct answer earns all the points of the question.</li>
                    <li>A wrong or unanswered question earns zero: there is no negative marking.</li>
                    <li>Your score is calculated when you submit, and later changes to the points of a question do not change it.</li>
                </InfoList>
                <p>After submitting you can review your correct answers and your mistakes.</p>
            </InfoSection>

            <InfoSection id="leaderboards" title="Leaderboards">
                <p>
                    Each subject has a leaderboard, and a global one adds up all the subjects. Only your first
                    submitted attempt at each official test counts. You can retake a test as often as you like,
                    but retakes are practice.
                </p>
                <p>
                    See the <InfoLink href="/ranking-criteria">ranking criteria</InfoLink> for the full rules,
                    examples and tie-breakers.
                </p>
            </InfoSection>

            <InfoSection id="badges" title="Badges">
                <p>
                    Badges are awarded automatically when you submit official tests and meet a requirement, such as
                    completing a number of tests, getting perfect scores or reaching a total of points. Each badge
                    is earned once, and you choose whether it is shown on your public profile.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
