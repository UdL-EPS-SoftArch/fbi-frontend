Feature: Only eligible results count in rankings
  In order not to be confused when a test is withdrawn
  As a platform user
  I want leaderboards and results to show which results currently count

  Background:
    Given the student has submitted two official tests of a new subject, scoring 1 and 2

  Scenario: Withdrawing a test recalculates the subject leaderboard
    When I open the leaderboard of that subject
    Then "demo" should have a subject score of 3
    When an administrator withdraws the test where the student scored 2
    And I reload the page
    Then "demo" should have a subject score of 1
    When an administrator publishes that test again
    And I reload the page
    Then "demo" should have a subject score of 3

  Scenario: The result of a withdrawn test is labelled until it is published again
    Given I am logged in as a student
    And an administrator withdraws the test where the student scored 2
    When I open the result of the student's attempt on that test
    Then I should see "Test withdrawn – not counting"
    When an administrator publishes that test again
    And I reload the page
    Then I should not see "Test withdrawn – not counting"
    And I should see "Counts for the leaderboard"

  Scenario: Administrators and custom tests never appear in the subject leaderboard
    Given an administrator has submitted one of those tests
    And the student has submitted a custom test of that subject
    When I open the leaderboard of that subject
    Then the leaderboard should only list "demo" with a subject score of 3

  Scenario: The subject leaderboard fits on a phone
    Given I use a phone screen
    When I open the leaderboard of that subject
    Then "demo" should have a subject score of 3
    And the page should not scroll horizontally
