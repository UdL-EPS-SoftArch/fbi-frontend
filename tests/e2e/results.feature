Feature: Results summary
  In order to understand how I did
  As a user who has submitted a test
  I want to see my score and counts right after submitting

  Background:
    Given a published official test with 5 questions

  Scenario: A first official attempt shows the stored score, counts and badges
    Given I am logged in as a student
    And a badge for completing official tests is available
    And the student has started the test
    When I choose "Mercury"
    And I should see the answer status "Saved"
    And I submit the test
    Then I should be on the results page of the attempt
    And I should see the score "1 / 5"
    And I should see the counts 1 correct, 0 incorrect and 4 unanswered
    And I should see "Counts for the leaderboard"
    And I should see that I earned the new badge
    And I should see the links "Subject leaderboard", "Review answers" and "Retake"

  Scenario: Another attempt of an official test is practice
    Given I am logged in as a student
    And the student has already submitted the test once
    And the student has started the test
    When I submit the test
    Then I should see "Practice retake – doesn't change your leaderboard score"

  Scenario: An administrator's attempt is not competitive
    Given an administrator has submitted an attempt of the test
    And I am logged in as an administrator
    When I open the results page of that attempt
    Then I should see "Validation – not competitive"

  Scenario: Another user's attempt is not shown
    Given an administrator has submitted an attempt of the test
    And I am logged in as a student
    When I open the results page of that attempt
    Then I should see "Not authorized"

  Scenario: An attempt still in progress goes back to the test
    Given I am logged in as a student
    And the student has started the test
    When I open the results page of that attempt
    Then I should see question 1 of 5 with its options
