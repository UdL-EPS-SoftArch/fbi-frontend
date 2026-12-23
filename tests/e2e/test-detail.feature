Feature: Test detail page
  In order to decide whether to take a test
  As a platform user
  I want to see its public details before taking it

  Background:
    Given a published custom test by "demo" with difficulty "EASY" and tags "joins, sql"

  Scenario: A visitor sees the public details but never the questions
    Given I am a visitor
    When I open the test detail page
    Then I should see the test details:
      | Subject    | the test subject |
      | Year       | 2026             |
      | Type       | Custom           |
      | Questions  | 5                |
      | Author     | demo             |
      | Difficulty | Easy             |
      | Tags       | joins, sql       |
    And the page should not contain the questions or their answers

  Scenario: A visitor is asked for an account to take the test
    Given I am a visitor
    When I open the test detail page
    And I click the button "Take test"
    Then I should see the dialog "Account required"
    And the dialog should offer "Log in" back to the test and "Register"

  Scenario: A logged-in student can start, continue and see the best score
    Given I am logged in as a student
    When I open the test detail page
    Then the "Start" link should open the take page
    And I should not see "Attempts:"
    Given "demo" has an attempt in progress on the test
    When I reload the page
    Then the "Continue" link should open the take page
    Given "demo" submits that attempt
    When I reload the page
    Then the "Retake" link should open the take page
    And I should see "Attempts: 1 · Best: 0 / 10"

  Scenario: Another author’s draft test is not available
    Given a draft custom test by "admin"
    And I am logged in as a student
    When I open the test detail page
    Then I should see the heading "Test not available"

  Scenario: A private test is not available to a visitor
    Given the test is made private
    And I am a visitor
    When I open the test detail page
    Then I should see the heading "Test not available"

  Scenario: The test detail page fits on a phone
    Given I use a phone screen
    When I open the test detail page
    Then the page should not scroll horizontally

  @custom-test-visibility
  Scenario: A student with a direct link can take another author's private test
    Given a published custom test by "admin" with difficulty "EASY" and tags "joins, sql"
    And the test is made private
    And I am logged in as a student
    When I open the test detail page
    Then the "Start" link should open the take page
    And the page should not contain the questions or their answers
    When I click the button "Start"
    Then I should see the button "Start"
    When I click the button "Start"
    Then I see "Which join keeps every row of the left table?" as question 1 of 5
