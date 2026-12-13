Feature: Confirm submission
  In order to avoid submitting a test by accident
  As a user taking a test
  I want to confirm before my answers are graded

  Background:
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test

  Scenario: Cancelling the confirmation keeps my answers
    Given I use a phone screen
    When I choose "Mercury"
    And I should see the answer status "Saved"
    And I click the button "Submit"
    Then I should see the dialog "Submit this test?"
    And the dialog should mention "1 answered, 4 unanswered"
    And the dialog should mention "Unanswered questions score zero."
    And the page should not scroll horizontally
    When I click "Cancel" in the dialog
    Then the dialog should be closed
    And "Mercury" should be selected
    And the attempt should be "IN_PROGRESS" on the server

  Scenario: Confirming twice submits once and opens the results
    Given the submission is slow
    When I click the button "Submit"
    And I double-click "Confirm" in the dialog
    Then "Submitting…" in the dialog should be disabled
    And I should be on the results page of the attempt
    And the attempt should be "SUBMITTED" on the server
    And the browser should have sent 1 submission

  Scenario: An attempt already submitted elsewhere opens its results
    Given the attempt is submitted on the server
    When I click the button "Submit"
    And I click "Confirm" in the dialog
    Then I should be on the results page of the attempt
