Feature: Take a test
  In order to assess my knowledge
  As a student
  I want to answer a published test and have my answers saved as I go

  Scenario: Starting shows the questions and saves each answer without revealing the correct ones
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test
    Then I should see "Official test"
    And I should see question 1 of 5 with its options
    When I choose "Mercury"
    Then I should see the answer status "Saved"
    And I should see the progress "1 of 5 answered"
    When I choose "Venus"
    Then I should see the answer status "Saved"
    And the server should have "Venus" as the only answer to question 1
    And nothing the browser received should reveal the correct answers

  Scenario: I can move between questions on a phone and continue later
    Given a published official test with 5 questions
    And I am logged in as a student
    And I use a phone screen
    And the student has started the test
    When I choose "Mercury"
    And I click the button "Next"
    Then I should see question 2 of 5 with its options
    When I reload the page
    And I go to question 1 from the question list
    Then "Mercury" should be selected
    And the page should not scroll horizontally

  Scenario: A practice test is labelled and a failed save can be retried
    Given a published custom test with 5 questions by "demo"
    And I am logged in as a student
    And the student has started the test
    Then I should see "Practice (custom test)"
    When the attempt is finished on the server
    And I choose "Mercury"
    Then I should see the answer status "Not saved – retry"
    And I should see the button "Retry"

  Scenario: A test withdrawn while I take it is explained
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test
    And I choose "Mercury"
    And I should see the answer status "Saved"
    And an administrator withdraws the test
    When I choose "Venus"
    Then I should see "This test has been withdrawn. You can still submit it, but the result won't count unless the test is published again."
    And the server should have "Mercury" as the only answer to question 1

  @practice
  Scenario Outline: A public custom test has practice results for authenticated users
    Given a published custom test with 5 questions by "<author>"
    And I am logged in as <role>
    When I open the page of the test
    And I click the link "Start"
    And I press "Start" on the take page
    Then I should see "Practice (custom test)"
    And the attempt should not be labelled as validation
    When I answer "Mercury" and submit the test
    Then I should see the heading "Results"
    And I should see the score "1 / 5"
    And I should see "Practice – doesn't count for rankings"
    When I visit "/me/history"
    Then my history should list 1 practice attempt of the test

    Examples:
      | author | role             |
      | admin  | a student        |
      | demo   | an administrator |

  @practice
  Scenario: I can repeatedly practise my own published private test
    Given a privately published custom test with 5 questions by "demo"
    And I am logged in as a student
    And I use a phone screen
    When I visit "/my-tests"
    And I open my published private test
    And I click the link "Start"
    And I press "Start" on the take page
    And I answer "Mercury" and submit the test
    And I click the link "Retake"
    And I press "Retake" on the take page
    And I answer "Mercury" and submit the test
    And I click the link "Retake"
    And I press "Retake" on the take page
    And I answer "Mercury" and submit the test
    Then I should see the score "1 / 5"
    And I should see "Practice – doesn't count for rankings"
    And the page should not scroll horizontally
    When I visit "/me/history"
    Then my history should list 3 practice attempts of the test
    And the page should not scroll horizontally
