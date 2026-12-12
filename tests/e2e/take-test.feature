Feature: Take a test
  In order to assess my knowledge
  As a student
  I want to answer a published test and have my answers saved as I go

  Background:
    Given a published official test with 5 questions
    And I am logged in as a student

  Scenario: Starting creates an attempt and shows the questions without the correct answers
    When I open the take page, recording what the browser receives
    Then I should see "Official test"
    When I click the button "Start"
    Then I should see question 1 of 5 with its options
    And I should see the progress "0 of 5 answered"
    And the student should have 1 attempt in progress on the test
    And nothing the browser received should reveal the correct answers

  Scenario: Each answer is saved on the server and can be changed
    Given the student has started the test
    When I choose "Mercury"
    Then I should see the answer status "Saved"
    And I should see the progress "1 of 5 answered"
    When I choose "Venus"
    Then I should see the answer status "Saved"
    And the server should have "Venus" as the only answer to question 1
    And nothing the browser received should reveal the correct answers

  Scenario: I can move between questions and continue later
    Given the student has started the test
    When I choose "Mercury"
    And I click the button "Next"
    Then I should see question 2 of 5 with its options
    When I go to question 5 from the question list
    Then I should see question 5 of 5 with its options
    When I reload the page
    And I go to question 1 from the question list
    Then "Mercury" should be selected
    And I should see the progress "1 of 5 answered"

  Scenario: A custom test is labelled as practice
    Given a published custom test with 5 questions by "demo"
    When I open the take page
    Then I should see "Practice (custom test)"

  Scenario: A failed save can be retried
    Given the student has started the test
    And the attempt is finished on the server
    When I choose "Mercury"
    Then I should see the answer status "Not saved – retry"
    And I should see the button "Retry"

  Scenario: A test withdrawn while I take it is explained
    Given the student has started the test
    And I choose "Mercury"
    And I should see the answer status "Saved"
    And an administrator withdraws the test
    When I choose "Venus"
    Then I should see the answer status "Not saved"
    And the server should have "Mercury" as the only answer to question 1
    And "Mercury" should be selected
    And I should see "This test has been withdrawn. You can still submit it, but the result won't count unless the test is published again."

  Scenario: The take page fits on a phone
    Given I use a phone screen
    And the student has started the test
    Then the page should not scroll horizontally
