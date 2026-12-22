Feature: Account required for restricted actions
  In order to know what to do next
  As a visitor
  I want a clear prompt when an action needs an account

  Scenario: A visitor who tries to create a test is asked for an account
    Given I am a visitor
    When I visit "/tests"
    And I click the button "Create test"
    Then I should see the dialog "Account required"
    And the dialog should mention "You need an account to continue"
    And the dialog should link "Log in" to "/login?returnTo=%2Fmy-tests%2Fnew"
    And the dialog should link "Register" to "/users/register?returnTo=%2Fmy-tests%2Fnew"

  Scenario: The login page repeats the message and brings the visitor back
    Given I am a visitor
    When I visit "/tests"
    And I click the button "Create test"
    And I click the link "Log in" in the dialog
    Then I should be on "/login?returnTo=%2Fmy-tests%2Fnew"
    And I should see the message "You need an account to continue"

  Scenario: A visitor who tries to report a test is asked for an account
    Given a published custom test by "demo" with difficulty "EASY" and tags "joins, sql"
    And I am a visitor
    When I open the test detail page
    And I click the button "Report"
    Then I should see the dialog "Account required"
    And the dialog should offer "Log in" back to the test and "Register"

  Scenario: A logged-in student is not asked for an account
    Given I am logged in as a student
    When I visit "/tests"
    Then the link "Create test" should lead to "/my-tests/new"
