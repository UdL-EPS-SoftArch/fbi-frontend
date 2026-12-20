Feature: Continue an unfinished attempt
  In order not to lose my answers if I close the page
  As a student
  I want to continue a test I started but didn't submit

  Background:
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test

  Scenario: I continue my attempt from the test page with my answers restored
    Given I choose "Venus"
    And I should see the answer status "Saved"
    When I open the page of the test
    And I click the link "Continue"
    Then I should be on the take page of the test
    And "Venus" should be selected
    And I should see the progress "1 of 5 answered"

  Scenario: My history shows the attempt in progress apart from the submitted ones
    Given I choose "Venus"
    And I should see the answer status "Saved"
    When I visit "/me/history"
    Then the "In progress" section should list the test with "Continue" opening its take page
    And the submitted attempts should not list the test
    When I continue the test from my history
    Then "Venus" should be selected

  Scenario: An abandoned attempt is not graded and can't be continued
    Given the attempt is finished on the server
    When I open the results page of that attempt
    Then I should see "Abandoned – not graded"
    And I should see "This attempt was not submitted, so it has no score. It can't be continued."
    And I should not see the link "Continue"
    When I open the page of the test
    Then I should not see the link "Continue"
    And the "Start" link should open the take page of the test
