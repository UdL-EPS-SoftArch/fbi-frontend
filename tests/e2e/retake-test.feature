Feature: Retake a test
  In order to practise a test I already completed
  As a student
  I want to retake it knowing whether it changes my leaderboard score

  Background:
    Given I am logged in as a student

  Scenario: Retaking an official test warns that it is practice
    Given a published official test with 5 questions
    And the student has already submitted the test once
    When I open the page of the test
    And I click the link "Retake"
    Then I should be on the take page of the test
    When I click the button "Retake"
    Then I should see the dialog "This retake is practice"
    And the dialog should mention "Your leaderboard score stays at 0 / 5, the score of your first attempt."
    When I click the button "Start retake"
    Then I should see question 1 of 5 with its options

  Scenario: Retaking a custom test starts without a warning
    Given a published custom test with 5 questions by "demo"
    And the student has already submitted the test once
    When I open the take page of the test
    And I click the button "Retake"
    Then I should see question 1 of 5 with its options
    And the dialog should be closed

  Scenario Outline: The results of a retake compare it with my best score
    Given a published official test with 5 questions
    And the student has already submitted the test once
    And the student has started the test
    When I answer "<answer>" and submit the test
    Then I should see "<comparison>"
    And I should see "Practice retake – doesn't change your leaderboard score"

    Examples:
      | answer  | comparison                                       |
      | Mercury | New personal best! Your previous best was 0 / 5. |
      | Venus   | Same as your best (0 / 5).                       |
