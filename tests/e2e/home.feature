Feature: Home page
  In order to quickly see what the platform offers
  As a platform user
  I want a home page with featured tests and a leaderboard summary

  Background:
    Given "demo" has submitted a featured official test

  Scenario: A visitor sees featured tests, the top 5 and the calls to action
    Given I am a visitor
    When I go to "/"
    Then I should see the featured test with its subject and the type "Official"
    And the featured test should link to its detail page
    And the leaderboard summary should show "demo" with a position and a score
    And the leaderboard summary should show at most 5 entries
    And the link "See full leaderboard" should lead to "/leaderboard"
    And the link "Register" should lead to "/users/register"
    And the link "Log in" should lead to "/login"
    And I should not see the link "Continue practising"

  Scenario: A logged-in student is invited to keep practising
    Given I am logged in as a student
    When I go to "/"
    Then the link "Continue practising" should lead to "/me/history"
    And I should not see the link "Register"

  Scenario: The home page fits on a phone
    Given I use a phone screen
    When I go to "/"
    Then the page should not scroll horizontally
